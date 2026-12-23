import { scriptureLoader } from './scripture';
import { pauseSync } from './sync';
import { cards, setBibleZoom } from './cards';
import { keys, options, Options, StageSettings, switches, views } from './options';
import { Ledger, Part, part, Result, schedule, time } from './talk';
import { report } from './report';
import { App, Component, MarkdownRenderer, MarkdownView, Modal, Notice, Platform, Plugin, Scope, setIcon, TFile } from 'obsidian';
import { Block, blocks, measure, Mode, paginate, sections } from './pages';
import { button, setupMenu } from './preferences';
import { keepAwake, timer, TimerState } from './session';

interface Resume {
  key?: string;
  index: number;
  scroll: number;
  timer: TimerState;
  ledger?: Ledger;
  rehearsing?: boolean;
  prefs?: Options;
  baseline?: Options;
}

export default class StageMode extends Plugin {
  private stage?: Stage;
  private recent = new Map<TFile, { state: Resume, expiry: number }>();

  async onload() {
    const prefs = options(await this.loadData());
    this.addSettingTab(new StageSettings(this.app, this, prefs, () => {
      this.stage?.setHistory(prefs.history);
      return this.saveData(prefs);
    }));
    const open = () => {
      if (this.stage) return;
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!view?.file) {
        new Notice('Öffne zuerst eine Markdown-Notiz.');
        return;
      }
      const file = view.file;
      const saved = this.recent.get(file);
      if (saved) {
        clearTimeout(saved.expiry);
        this.recent.delete(file);
      }
      const local = this.app.metadataCache.getFileCache(file)?.frontmatter?.stage;
      const config = options(local && typeof local === 'object' ? local : null, prefs);
      // Retain session overrides only while the underlying setting stays unchanged.
      const prior = saved?.state;
      const session = { ...config };
      if (prior?.prefs && prior.baseline) {
        for (const key of keys) {
          if (config[key] === prior.baseline[key]) session[key] = prior.prefs[key];
        }
        if (config.view === prior.baseline.view) session.view = prior.prefs.view;
      }
      // Notes cannot opt into history or change another plugin’s lifecycle.
      session.history = prefs.history;
      session.pauseSync = prefs.pauseSync;
      this.stage = new Stage(this.app, file, view.editor.getValue(),
        view.containerEl.ownerDocument, saved?.state, session, state => {
          if (state) {
            const expiry = setTimeout(() => this.recent.delete(file), 5 * 60_000);
            this.recent.set(file, { state: { ...state, baseline: config }, expiry });
          }
          this.close();
        });
      try { this.stage.load(); }
      catch (error) {
        this.close();
        throw error;
      }
    };
    this.addCommand({ id: 'open', name: 'Stage Mode öffnen', callback: open });
    this.addRibbonIcon('presentation', 'Stage Mode öffnen', open);
  }

  private close() {
    this.stage?.unload();
    this.stage = undefined;
  }

  onunload() {
    this.close();
    for (const saved of this.recent.values()) clearTimeout(saved.expiry);
    this.recent.clear();
  }
}

class Stage extends Component {
  private win = this.doc.defaultView!;
  private prior = this.doc.activeElement as HTMLElement | null;
  private root = this.doc.body.createDiv('stage-mode-overlay');
  private header = this.root.createEl('header');
  private aa = button(this.header, 'Aa', () => this.locked && this.prefs.appearance ? this.lock(false) : this.panel(this.menu));
  private clock = button(this.header, '', () => {});
  private counter = button(this.header, '…', () => this.panel(this.drawer));
  private status = this.root.createDiv('sm-status');
  private partName = this.status.createSpan();
  private remaining = this.status.createSpan();
  private preview = this.root.createDiv('sm-preview');
  private summary = this.root.createDiv('sm-report');
  private locked = false;
  private rehearsing = false;
  private lockButton!: HTMLButtonElement;
  private practiceButton?: HTMLButtonElement;
  private ledger = new Ledger();
  private parts: Part[] = [];
  private headings: HTMLElement[] = [];
  private firstSection: number[] = [];
  private jump?: HTMLButtonElement;
  private marked?: HTMLElement;
  private duration?: number;
  private total = 0;
  private watch!: ReturnType<typeof timer>;
  private frame = this.root.createDiv('sm-frame');
  private prev = button(this.frame, '‹', () => this.step(-1));
  private next = button(this.frame, '›', () => this.step(1));
  private zen = this.root.createDiv('sm-zen');
  private progress = this.root.createDiv('sm-progress');
  private menu = this.root.createDiv('sm-menu');
  private drawer = this.root.createDiv('sm-drawer');
  private active?: HTMLElement;
  private hideId = 0;
  private confirmId = 0;
  private requestExit!: () => void;
  private cancelExit!: () => void;
  private resizeId = 0;
  private rendering?: Component;
  private groups?: HTMLElement[][];
  private pages: Block[][] = [];
  private index = 0;
  private mode: Mode = 'hybrid';
  private content?: HTMLElement;

  constructor(private app: App, private file: TFile, private source: string,
    private doc: Document, private resume: Resume | undefined, private prefs: Options,
    private close: (state?: Resume) => void) { super(); }

  onload() {
    const fm = this.app.metadataCache.getFileCache(this.file)?.frontmatter;
    this.registerDomEvent(this.win, 'pagehide', () => this.close());
    this.root.tabIndex = -1;
    this.root.focus();
    this.summary.setAttribute('role','dialog');
    this.summary.ariaLabel = 'Probenauswertung';
    this.summary.setAttribute('aria-modal','true');
    this.summary.hidden = this.status.hidden = this.preview.hidden = true;
    this.menu.hidden = this.drawer.hidden = true;
    this.idle();
    this.rehearsing = !!this.resume?.rehearsing;
    this.ledger = this.resume?.ledger ?? new Ledger();
    const seconds = typeof fm?.duration === 'string' || typeof fm?.duration === 'number' ?
      Math.round(Number(fm.duration) * 60) : NaN;
    if (Number.isFinite(seconds) && seconds >= 0) this.duration = seconds;
    setIcon(this.prev, 'chevron-left');
    setIcon(this.next, 'chevron-right');
    this.prev.classList.add('sm-left');
    this.next.classList.add('sm-right');
    this.prev.ariaLabel = 'Vorherige Seite';
    this.next.ariaLabel = 'Nächste Seite';
    this.clock.classList.add('sm-clock');
    this.watch = timer(this, this.clock, this.duration ?? 0, this.resume?.timer,
      () => this.locked && this.prefs.reset, ms => this.tick(ms), this.prefs.warning);
    if (this.prefs.awake) keepAwake(this, this.doc);
    button(this.zen, 'Gliederung', () => this.panel(this.drawer));
    const exit = button(this.zen, '', () => this.requestExit());
    const exitLabel = exit.createSpan({ text: 'Beenden' });
    this.cancelExit = () => {
      this.win.clearTimeout(this.confirmId);
      this.confirmId = 0;
      exitLabel.textContent = 'Beenden';
    };
    this.requestExit = () => {
      if (this.closeReader) return this.closeReader();
      if (this.locked && this.prefs.exit) {
        new Notice(this.prefs.appearance ? 'Zuerst oben links entsperren.' : 'Zuerst im Aa-Menü entsperren.');
        return;
      }
      if (this.confirmId && !this.zen.hidden) {
        this.cancelExit();
        if (this.rehearsing && this.parts.length) return this.finish();
        return this.close({ ...this.snapshot(this.watch.read()), ledger: this.ledger, rehearsing: this.rehearsing, prefs: this.prefs });
      }
      this.win.clearTimeout(this.confirmId);
      this.zen.hidden = false;
      this.idle();
      exitLabel.textContent = this.rehearsing ? 'Probe beenden?' : 'Wirklich beenden?';
      this.confirmId = this.win.setTimeout(this.cancelExit, 3000);
    };
    const icons = ['list', 'log-out'];
    Array.from(this.zen.children).forEach((item, i) => {
      const icon = this.doc.createElement('span');
      setIcon(icon, icons[i]);
      item.prepend(icon);
    });
    this.register(() => {
      for (const id of [this.hideId, this.confirmId, this.resizeId]) this.win.clearTimeout(id);
      this.rendering = undefined;
      this.root.remove();
      this.prior?.focus?.({ preventScroll: true });
    });
    this.mode = setupMenu(this.root, this.menu, fm?.breaks, (mode, rerender) => {
      this.mode = mode;
      if (rerender) void this.render();
      else this.layout();
    });
    this.tools();
    this.lock(this.prefs.lock);
    if (Platform.isMobile) {
      const stage = this;
      let closing = false;
      const modal = new class extends Modal {
        onOpen() {
          this.containerEl.addClass('stage-mode-modal');
          this.containerEl.append(stage.root);
        }
        close() {
          if (closing) super.close();
          else stage.requestExit();
        }
      }(this.app);
      this.register(() => { closing = true; modal.close(); });
      modal.open();
      this.root.focus();
      this.hideNavigation();
    }
    this.inputs();
    if (this.prefs.pauseSync) pauseSync(this.app, this);
    void this.render();
  }

  private hideNavigation() {
    // Obsidian's internal scroll-to-fullscreen hook also updates native iOS bars.
    const nav = (this.app as App & {
      mobileNavbar?: { hideNavigation(): void; restoreNavigation(): void };
    }).mobileNavbar;
    if (!Platform.isPhone || typeof nav?.hideNavigation !== 'function' ||
        typeof nav.restoreNavigation !== 'function') return;

    const body = this.doc.body;
    const hidden = () => body.classList.contains('is-hidden-nav');
    const wasHidden = hidden();
    if (!wasHidden) nav.hideNavigation();
    if (!hidden()) return;

    // Obsidian can restore navigation after the keyboard closes.
    const observer = new MutationObserver(() => {
      if (!hidden()) nav.hideNavigation();
    });
    observer.observe(body, { attributes: true, attributeFilter: ['class'] });
    this.register(() => {
      observer.disconnect();
      if (!wasHidden) nav.restoreNavigation();
    });
  }

  private tools() {
    const row = (label: string) => {
      this.menu.createDiv({cls:'sm-label', text:label});
      return this.menu.createDiv('sm-actions');
    };
    const modes = row('Ansicht');
    for (const view of views) {
      const item = button(modes, view, () => {
        if (this.prefs.view === view) return;
        this.prefs.view = view;
        for (const b of Array.from(modes.children)) b.setAttribute('aria-pressed', String(b === item));
        void this.render();
      });
      item.setAttribute('aria-pressed', String(this.prefs.view === view));
    }
    const actions = row('Vortrag');
    this.lockButton = button(actions, 'Sperren', () => { this.panel(); this.lock(!this.locked); });
    if (this.prefs.practice) {
      this.practiceButton = button(actions, 'Probe starten', () => {
        if (!this.groups) return;
        this.panel();
        if (this.rehearsing) this.finish();
        else {
          this.rehearsing = true;
          this.ledger = new Ledger();
          this.watch.reset();
          this.layout();
          this.go(0);
          this.watch.reset(true);
        }
      });
      if (this.prefs.history) button(actions, 'Verlauf', () => this.results()).addClass('sm-history');
    }
    const details = this.menu.createEl('details');
    details.createEl('summary', {text:'Optionen für diese Sitzung'});
    for (const key of keys) {
      if (['lock','history','practice','awake','pauseSync'].includes(key)) continue;
      const item = button(details, switches[key][0], () => {
        this.prefs[key] = !this.prefs[key];
        item.setAttribute('aria-pressed', String(this.prefs[key]));
        if (key === 'appearance' || key === 'reset' || key === 'exit') {
          if (this.locked && this.prefs.appearance) this.panel();
          this.lock(this.locked);
        }
        if (['appearance','links','reset','exit'].includes(key)) return;
        if (key === 'progress') { this.progress.hidden = !this.prefs.progress; return; }
        if (key === 'clock') { this.clock.hidden = !this.prefs.clock && !this.rehearsing; return; }
        if (key === 'bibleZoom') {
          if (this.content) setBibleZoom(this.content, this.prefs.bibleZoom);
          return;
        }
        if (['autoBible','cues'].includes(key)) void this.render();
        else this.layout();
      });
      item.setAttribute('aria-pressed', String(this.prefs[key]));
    }
  }

  private lock(on: boolean) {
    this.locked = on;
    this.cancelExit();
    this.lockButton.textContent = on ? 'Entsperren' : 'Sperren';
    if (this.practiceButton) this.practiceButton.disabled = on && (this.prefs.exit || this.prefs.reset);
    const protectedMenu = on && this.prefs.appearance;
    this.aa.textContent = protectedMenu ? 'Entsperren' : 'Aa';
    if (protectedMenu) setIcon(this.aa, 'lock');
    else this.aa.createSpan({cls:'sm-caret'});
    this.aa.ariaLabel = protectedMenu ? 'Vortrag entsperren' : 'Darstellung und Vortrag';
    this.clock.title = on && this.prefs.reset ? 'Start / Pause' : 'Start / Pause · Zum Zurücksetzen 0,8 Sekunden gedrückt halten';
  }

  setHistory(enabled: boolean) {
    // Opting out also applies to a running rehearsal in another window.
    if (!enabled) {
      this.prefs.history = false;
      if (this.active === this.summary) this.panel();
      this.summary.empty();
      this.menu.querySelector('.sm-history')?.remove();
    }
  }

  private results(current?: Result) {
    const key = 'stage-mode-probes:' + JSON.stringify([this.app.vault.getName(), this.file.path]);
    report(this.summary, key, this.prefs.history, current, () => this.panel());
    this.panel(this.summary);
  }

  private finish() {
    const elapsed = this.watch.stop();
    const result = this.ledger.result(this.parts, elapsed, this.total);
    this.rehearsing = false;
    this.ledger = new Ledger();
    this.watch.reset();
    this.layout();
    this.results(result);
  }

  private plan() {
    const parts: Part[] = [];
    this.headings = [];
    this.firstSection = [];
    this.pages.forEach((page, i) => {
      this.firstSection.push(parts.length);
      for (const b of page) if (b.heading === 2) {
        const p = part(b.el.textContent || '', i);
        if (!this.prefs.plan) {
          p.seconds = 0;
          p.title = b.el.textContent?.trim() || p.title;
        }
        this.headings.push(b.el);
        parts.push(p);
      }
    });
    if (!parts.length) parts.push(part('Vortrag', 0));
    this.parts = parts;
    const planned = schedule(parts);
    this.total = this.duration ?? planned;
    this.status.title = this.duration && planned && this.duration !== planned ?
      'Abschnitte: ' + time(planned) + ' · Gesamtzeit: ' + time(this.duration) : '';
    this.watch.duration(this.total);
    if (this.practiceButton) this.practiceButton.textContent = this.rehearsing ? 'Probe beenden' : 'Probe starten';
  }

  private tick(ms: number) {
    const part = this.parts[this.ledger.index];
    if (!part || this.status.hidden) return;
    if (ms < this.ledger.entered || ms === 0) this.ledger.move(this.ledger.index, ms);
    const start = part.start;
    const offset = start === undefined ? 0 : this.ledger.entered / 1000 - start;
    const seconds = Math.floor(ms / 1000);
    const left = part.seconds - (seconds - (start ?? this.ledger.entered / 1000));
    const delta = left < 0 ? '+' + time(-left) : time(left);
    const label = (this.rehearsing ? 'Probe · ' : '') + part.title;
    const detail = part.seconds ? (start !== undefined && this.ledger.index && Math.abs(offset) >= .5 ?
      'Start ' + time(offset,true) + ' · ' : '') + delta : '';
    if (this.partName.textContent !== label) this.partName.textContent = label;
    if (this.remaining.textContent !== detail) this.remaining.textContent = detail;
    this.remaining.classList.toggle('sm-late', !!part.seconds && left < 0);
  }

  private snapshot(timer: TimerState): Resume {
    if (this.resume) return { ...this.resume, timer };
    const page = this.pages[this.index] ?? [];
    const el = this.content;
    // Anchor within a scrolling page so a different break mode can split it again.
    if (el && el.scrollTop > 0) {
      const top = el.getBoundingClientRect().top;
      const block = page.find(b => b.el.getBoundingClientRect().bottom > top);
      if (block) return {
        index: this.index, key: block.key, timer,
        scroll: top - block.el.getBoundingClientRect().top
      };
    }
    return { index: this.index, key: page[0]?.key, timer, scroll: 0 };
  }

  private async render() {
    // Capture before the old DOM is detached, including across rapid view changes.
    if (this.groups) this.resume = this.snapshot(this.watch.read());
    if (this.rendering) this.removeChild(this.rendering);
    const owner = this.rendering = this.addChild(new Component());
    this.prev.disabled = this.next.disabled = true;
    this.groups = undefined;
    const el = this.content = this.frame.createDiv('markdown-rendered markdown-preview-view stage-mode-content');
    el.style.visibility = 'hidden';
    owner.register(() => el.remove());
    try {
      const loadScripture = scriptureLoader(this.app, this.file.path, owner);
      for (const chunk of sections(this.source, this.mode)) {
        const group = el.createDiv('sm-section');
        await MarkdownRenderer.render(this.app, chunk, group, this.file.path, owner);
        if (this.rendering !== owner) return;
        cards(group, this.prefs, anchor => this.layout(anchor));
        await loadScripture(group);
        if (this.rendering !== owner) return;
      }
      const images = Array.from(el.querySelectorAll('img'), img => {
        img.loading = 'eager';
        return img.decode();
      });
      const ready = Promise.allSettled([...images, this.doc.fonts.ready]);
      let timeout = 0;
      const fallback = new Promise<void>(resolve => {
        timeout = this.win.setTimeout(resolve, 1500);
      });
      owner.register(() => this.win.clearTimeout(timeout));
      await Promise.race([ready, fallback]);
      this.win.clearTimeout(timeout);
      if (owner !== this.rendering) return;
      this.groups = Array.from(el.children, blocks);
      this.layout();
    } catch (error) {
      if (owner !== this.rendering) return;
      console.error(error);
      new Notice('Stage Mode konnte die Notiz nicht rendern.');
      this.close();
    }
  }

  private closeReader?: () => void;
  private pendingLayout = false;

  private readCard(card: HTMLElement) {
    const content = this.content;
    if (!content || this.closeReader || !content.contains(card)) return;
    this.cancelExit();
    this.zen.hidden = true;
    const scroll = content.scrollTop;
    const marker = this.doc.createComment('Bibelstelle');
    card.replaceWith(marker);
    content.hidden = true;
    const reader = this.frame.createDiv('stage-mode-content markdown-rendered markdown-preview-view sm-reader');
    reader.append(card);
    this.root.classList.add('sm-reading-mode');
    this.clock.hidden = false;
    reader.tabIndex = -1;
    reader.focus({preventScroll:true});
    this.closeReader = () => {
      this.closeReader = undefined;
      marker.replaceWith(card);
      reader.remove();
      this.root.classList.remove('sm-reading-mode');
      this.clock.hidden = !this.prefs.clock && !this.rehearsing;
      content.hidden = false;
      content.scrollTop = scroll;
      this.root.focus({preventScroll:true});
      if (this.pendingLayout) {
        this.pendingLayout = false;
        this.layout();
      }
    };
  }

  private layout(toggled?: HTMLElement) {
    if (this.closeReader) {
      this.pendingLayout = true;
      return;
    }
    if (!this.content || !this.groups) return;
    const marked = this.marked;
    const saved = this.resume ?? this.snapshot(this.watch.read());
    const old = this.pages[this.index]?.find(block => block.key === saved.key);
    this.resume = undefined;
    const key = saved.key;
    const hadPages = this.pages.length > 0;
    const ratio = this.index / Math.max(1, this.pages.length - 1);
    const el = this.content;
    el.style.visibility = 'hidden';
    el.scrollTop = 0;
    for (const group of this.groups) for (const node of group) node.classList.remove('sm-off');
    const timed = this.prefs.plan && this.groups.some(group => group.some(node => {
      const title = node.matches('h2') ? node : node.querySelector(':scope > h2');
      return title && part(title.textContent || '', 0).seconds;
    }));
    this.root.classList.toggle('sm-highlight', this.prefs.highlight);
    this.status.hidden = !(timed || this.rehearsing);
    this.progress.hidden = !this.prefs.progress;
    this.clock.hidden = !this.prefs.clock && !this.rehearsing;
    this.preview.hidden = !this.prefs.preview && !(this.prefs.biblePreview && el.querySelector('.sm-reading'));
    this.pages = paginate(measure(this.groups, this.prefs.smart), this.mode, el.clientHeight, timed || this.rehearsing);
    this.plan();
    const all = this.pages.flat();
    const anchor = (old && all.find(b => b.el === old.el)) ?? all.find(b => b.key === key);
    for (const group of this.groups) for (const node of group) node.classList.add('sm-off');
    this.drawer.empty();
    let parent = '';
    const heading = this.drawer.createDiv({ cls: 'sm-label', text: 'Gliederung' });
    if (this.prefs.outline && this.total) heading.createSpan({text:time(this.total)});
    if (this.status.title && this.prefs.outline) heading.createDiv({cls:'sm-plan-note',text:this.status.title});
    this.pages.forEach((page, i) => {
      const title = page.find(b => b.heading)?.el.textContent;
      const prefix = parent && !page.some(b => b.heading === 1 || b.heading === 2) ? parent + ' · ' : '';
      for (const b of page) {
        if (b.heading === 1) parent = '';
        if (b.heading === 2) parent = b.el.textContent || '';
      }
      const excerpt = title || page.map(b => this.excerpt(b)).join(' ').trim().replace(/\s+/g, ' ').slice(0, 35);
      const entry = button(this.drawer, '', () => { this.go(i); this.panel(); });
      entry.createSpan({ text: String(i + 1) });
      const start = this.firstSection[i];
      const end = this.firstSection[i + 1] ?? this.headings.length;
      const sections = this.prefs.outline ? this.parts.slice(start, end) : [];
      entry.createSpan({ text: sections.length ? sections.map(p => p.title).join(' · ') : prefix + (excerpt || '—') });
      if (sections[0]?.seconds) entry.createSpan({ text: time(sections[0].seconds), cls:'sm-budget' });
    });
    this.jump = undefined;
    if (this.prefs.outline && (this.parts.length > 1 || this.parts[0].page > 0)) {
      this.jump = button(this.drawer, 'Nächster Hauptpunkt', () => {
        const index = this.nextSection();
        const next = this.parts[index];
        if (!next) return;
        this.go(next.page, 0, index);
        this.panel();
      });
      this.jump.addClass('sm-jump');
    }
    button(this.drawer, this.rehearsing ? 'Probe beenden …' : 'Beenden …', () => {
      this.panel();
      this.requestExit();
    }).addClass('sm-exit');
    const last = this.pages.length - 1;
    const fallback = hadPages ? Math.round(ratio * last) : Math.min(saved.index, last);
    // An expanded card can move to a new page. Keep the tapped control in view.
    const moved = toggled ? this.pages.findIndex(page => page.some(b => b.el.contains(toggled))) : -1;
    const pageIndex = moved >= 0 ? moved : anchor ? this.pages.findIndex(page => page.includes(anchor)) : fallback;
    const target = marked ? this.headings.indexOf(marked) : -1;
    this.go(pageIndex, 0, this.parts[target]?.page === pageIndex ? target : undefined);
    if (anchor && this.pages[pageIndex].includes(anchor)) {
      el.scrollTop += anchor.el.getBoundingClientRect().top - el.getBoundingClientRect().top + saved.scroll;
      this.updateScroll();
    }
    if (moved >= 0 && toggled) {
      const offset = toggled.getBoundingClientRect().top - el.getBoundingClientRect().top;
      if (offset < 0 || offset >= el.clientHeight) el.scrollTop += offset;
      this.updateScroll();
    }
    el.style.visibility = '';
  }

  private nextSection() {
    // Introductory pages count towards the first budget, but precede its heading.
    return this.index < this.parts[0].page ? 0 : this.ledger.index + 1;
  }

  private excerpt(block: Block) {
    const el = block.el;
    const title = el.matches('.sm-bible') ? el.querySelector('.callout-title-inner') : el.querySelector('.sm-bible .callout-title-inner');
    return title?.textContent?.trim() || el.textContent?.trim() ||
      el.querySelector('img')?.getAttribute('alt') || '';
  }

  private go(i: number, scroll = 0, target?: number) {
    if (!this.groups || !this.pages[i] || !this.content) return;
    for (const b of this.pages[this.index] ?? []) b.el.classList.add('sm-off');
    this.index = i;
    for (const b of this.pages[i]) b.el.classList.remove('sm-off');
    this.content.scrollTop = scroll === Infinity ? this.content.scrollHeight : scroll;
    this.marked?.classList.remove('sm-target');
    this.marked = undefined;
    const first = this.firstSection[i];
    const section = target ?? (this.parts[first]?.page === i ? first : Math.max(0, first - 1));
    if (target !== undefined && target !== first) {
      this.marked = this.headings[target];
      this.marked.classList.add('sm-target');
      this.content.scrollTop += this.marked.getBoundingClientRect().top - this.content.getBoundingClientRect().top;
    }
    const elapsed = this.watch.read().elapsed;
    this.ledger.move(section, elapsed);
    this.tick(elapsed);
    if (this.jump) this.jump.disabled = this.nextSection() >= this.parts.length;
    const next = this.pages[i + 1];
    const reading = this.prefs.biblePreview && next?.map(({el}) =>
      el.matches('.sm-reading') ? el : el.querySelector('.sm-reading')).find(Boolean);
    const label = reading && (reading.querySelector('.callout-title-inner') ?? reading.querySelector('.callout-title'))?.textContent?.trim();
    this.preview.textContent = label ? 'Als Nächstes · 📖 ' + (/^lies\s/i.test(label) ? label : 'Lies ' + label)
      : this.prefs.preview && next?.[0] ? this.excerpt(next[0]).split('\n')[0] : '';
    this.counter.textContent = (i + 1) + ' / ' + this.pages.length;
    this.progress.style.setProperty('--sm-complete', (100 * (i + 1) / this.pages.length) + '%');
    this.updateScroll();
    this.drawer.querySelector('[aria-current]')?.removeAttribute('aria-current');
    this.drawer.children[i + 1]?.setAttribute('aria-current', 'page');
    this.idle();
  }

  private updateScroll() {
    const el = this.content;
    if (!el) return;
    const more = el.scrollHeight - el.clientHeight - el.scrollTop > 0.5;
    this.frame.classList.toggle('sm-more', more);
    this.prev.disabled = !this.index && el.scrollTop <= 0.5;
    this.next.disabled = this.index === this.pages.length - 1 && !more;
  }

  private step(direction: number) {
    if (this.closeReader) {
      this.closeReader();
      this.go(this.index + direction);
      return;
    }
    const el = this.content;
    if (!el || !this.groups) return;
    const remaining = direction > 0 ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop;
    if (remaining > 0.5) {
      el.scrollTop += direction * Math.max(1, Math.round(el.clientHeight * .85));
      this.updateScroll();
    } else this.go(this.index + direction, direction < 0 ? Infinity : 0);
  }

  private idle() {
    this.win.clearTimeout(this.hideId);
    if (!this.active && !this.zen.hidden)
      this.hideId = this.win.setTimeout(() => this.zen.hidden = true, 4000);
  }

  private panel(target?: HTMLElement) {
    this.closeReader?.();
    if (this.active === this.summary) this.summary.empty();
    this.active = target === this.active ? undefined : target;
    this.summary.hidden = this.active !== this.summary;
    for (const panel of [this.header, this.frame, this.zen]) panel.inert = !this.summary.hidden;
    if (!this.summary.hidden) this.summary.querySelector('button')?.focus();
    this.menu.hidden = this.active !== this.menu;
    this.drawer.hidden = this.active !== this.drawer;
    if (this.active) {
      this.cancelExit();
      this.zen.hidden = true;
    }
    if (!this.drawer.hidden) {
      const current = this.drawer.querySelector<HTMLElement>('[aria-current]');
      if (current) this.drawer.scrollTop = current.offsetTop - (this.drawer.clientHeight - current.offsetHeight) / 2;
    }
    this.idle();
  }

  private inputs() {
    const reflow = () => {
      this.win.clearTimeout(this.resizeId);
      this.resizeId = this.win.setTimeout(() => this.layout(), 200);
    };
    this.registerDomEvent(this.win, 'resize', reflow);
    const viewport = this.win.visualViewport;
    if (viewport) {
      viewport.addEventListener('resize', reflow);
      this.register(() => viewport.removeEventListener('resize', reflow));
    }
    this.registerDomEvent(this.frame, 'load', reflow, true);
    // Obsidian and Scripture cards may fill embeds after MarkdownRenderer resolves.
    const embeds = new MutationObserver(records => {
      if (this.groups && records.some(r => r.target.parentElement?.closest('.internal-embed') ||
          (r.target.nodeType === 1 && (r.target as Element).matches('.internal-embed')))) reflow();
    });
    embeds.observe(this.frame, {childList:true, subtree:true, characterData:true});
    this.register(() => embeds.disconnect());
    this.doc.fonts.addEventListener('loadingdone', reflow);
    this.register(() => this.doc.fonts.removeEventListener('loadingdone', reflow));
    this.registerDomEvent(this.frame, 'scroll', e => {
      if (e.target === this.content && this.groups) {
        this.updateScroll();
        this.idle();
      }
    }, true);

    const scope = new Scope(this.app.scope);
    scope.register(null, null, e => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.view && e.view !== this.win)) return;
      if (this.active === this.summary && e.key !== 'Escape') return;
      if (this.closeReader && ['Home','End'].includes(e.key)) this.closeReader();
      if (e.key === 'Enter' && this.closeReader && !this.doc.activeElement?.closest('a,button')) {
        this.closeReader();
        return false;
      }
      if (!this.active && e.key === 'Enter' && this.doc.activeElement?.matches('.sm-zoom')) {
        this.readCard(this.doc.activeElement.closest<HTMLElement>('.sm-bible')!);
        return false;
      }
      switch (e.key) {
        case 'Escape':
          if (e.repeat) return false;
          if (this.active) this.panel();
          else this.requestExit();
          break;
        case 'Home': this.go(0); break;
        case 'End': this.go(this.pages.length - 1, Infinity); break;
        case ' ':
          if (this.root.querySelector('button:focus-visible')) return;
          this.step(e.shiftKey ? -1 : 1);
          break;
        case 'PageUp': case 'ArrowLeft': this.step(-1); break;
        case 'PageDown': case 'ArrowRight': this.step(1); break;
        default: return;
      }
      return false;
    });
    this.app.keymap.pushScope(scope);
    this.register(() => this.app.keymap.popScope(scope));
    // Keep pointer-activated buttons from acquiring keyboard focus on the next keydown.
    this.registerDomEvent(this.root, 'mousedown', e => {
      if ((e.target as Element).closest('button.sm-button')) {
        e.preventDefault();
        this.root.focus({ preventScroll: true });
      }
    });
    for (const type of ['touchstart', 'touchmove', 'touchend'] as const)
      this.registerDomEvent(this.root, type, e => e.stopPropagation(), { passive: true });

    this.registerDomEvent(this.root, 'click', e => {
      this.idle();
      const node = e.target as Element;
      if (this.active === this.summary && !this.summary.contains(node)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!this.active || this.active.contains(node) || this.aa.contains(node) || this.counter.contains(node)) return;
      e.preventDefault();
      e.stopPropagation();
      this.panel();
    }, true);

    const controls = 'button,input,textarea,select,video,audio,iframe,canvas,summary';
    const interactive = 'a,img,.image-embed,.callout,.internal-link,[role="button"]';
    let swiped = false;
    let start: PointerEvent | undefined;
    this.registerDomEvent(this.frame, 'pointerdown', e => {
      this.idle();
      swiped = false;
      const target = e.target as Element;
      const surface = target.closest('img,.image-embed,.callout');
      start = e.isPrimary && e.button === 0 && !target.closest(controls) &&
        (surface || !target.closest(interactive)) ? e : undefined;
    }, true);
    // Track swipes before the link lock stops pointerdown on linked images.
    for (const event of ['click','auxclick','mousedown','pointerdown'] as const) {
      this.registerDomEvent(this.frame, event, e => {
        if (this.locked && this.prefs.links && (e.target as Element).closest('a,.internal-link,.external-link')) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }, true);
    }
    this.registerDomEvent(this.frame, 'click', e => {
      if (!swiped || !e.detail) return;
      swiped = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    this.registerDomEvent(this.frame, 'click', e => {
      const node = e.target as Element;
      if (node.closest(controls) || node.closest('a,.internal-link,.external-link')) return;
      const title = node.closest('.sm-zoom');
      if (!this.closeReader && !title) return;
      e.stopPropagation();
      e.preventDefault();
      if (this.closeReader) this.closeReader();
      else this.readCard(title!.closest<HTMLElement>('.sm-bible')!);
    }, true);
    this.registerDomEvent(this.win, 'pointercancel', () => start = undefined);
    this.registerDomEvent(this.win, 'pointerup', e => {
      const first = start;
      start = undefined;
      if (!first || this.active || first.pointerId !== e.pointerId) return;
      const dx = e.clientX - first.clientX, dy = e.clientY - first.clientY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        swiped = true;
        this.step(dx < 0 ? 1 : -1);
      } else if (!this.closeReader && !(first.target as Element).closest(interactive) && Math.hypot(dx, dy) < 10 && e.timeStamp - first.timeStamp < 350) {
        const rect = this.frame.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        if (x <= .2 || x >= .8) {
          // Consume the synthetic click so iOS does not briefly reveal native controls.
          swiped = true;
          return this.step(x <= .2 ? -1 : 1);
        }
        this.cancelExit();
        this.zen.hidden = !this.zen.hidden;
        this.idle();
      }
    });
  }
}
