import { scriptureLoader } from './scripture';
import { cards, setBibleZoom } from './cards';
import { messages } from './i18n';
import { ClockMode, clockLabels, keys, options, Options, StageSettings, switchLabel } from './options';
import { App, Component, MarkdownRenderer, MarkdownView, Modal, Notice, Platform, Plugin, Scope, setIcon, TFile } from 'obsidian';
import { Block, blocks, measure, Mode, paginate, sections } from './pages';
import { button, setupMenu } from './preferences';
import { keepAwake, timer, TimerState } from './session';
import { normalizeNoteValue, noteDefs, replaceNoteBody, writeNoteBody } from './inputs';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

interface Resume {
  key?: string;
  index: number;
  scroll: number;
  timer: TimerState;
  prefs?: Options;
  baseline?: Options;
}

export default class StageMode extends Plugin {
  private stage?: Stage;
  private recent = new Map<TFile, { state: Resume, expiry: number }>();

  override async onload() {
    const savedData: unknown = await this.loadData();
    const prefs = options(isRecord(savedData) ? savedData : null);
    this.addSettingTab(new StageSettings(this.app, this, prefs, () => {
      return this.saveData(prefs);
    }));
    const open = () => {
      if (this.stage) return;
      const t = messages();
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!view?.file) {
        new Notice(t.openNoteFirst);
        return;
      }
      const file = view.file;
      const saved = this.recent.get(file);
      if (saved) {
        window.clearTimeout(saved.expiry);
        this.recent.delete(file);
      }
      const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
      const local: unknown = frontmatter?.stage;
      const config = options(isRecord(local) ? local : null, prefs);
      // Retain session overrides only while the underlying setting stays unchanged.
      const prior = saved?.state;
      const session = { ...config };
      if (prior?.prefs && prior.baseline) {
        for (const key of keys) {
          if (config[key] !== prior.baseline[key]) continue;
          if (key === 'clock') session.clock = prior.prefs.clock;
          else session[key] = prior.prefs[key];
        }
      }
      const stage = new Stage(this.app, file, view.editor.getValue(),
        view.containerEl.ownerDocument, saved?.state, session, state => {
          if (this.stage !== stage) return;
          if (state) {
            const prev = this.recent.get(file);
            if (prev) window.clearTimeout(prev.expiry);
            const expiry = window.setTimeout(() => this.recent.delete(file), 5 * 60_000);
            this.recent.set(file, { state: { ...state, baseline: config }, expiry });
          }
          this.close();
        });
      this.stage = stage;
      try { stage.load(); }
      catch (error) {
        this.close();
        throw error;
      }
    };
    this.addCommand({ id: 'open', name: messages().commandOpen, callback: open });
    this.addRibbonIcon('presentation', messages().ribbonOpen, open);
  }

  private close() {
    this.stage?.unload();
    this.stage = undefined;
  }

  override onunload() {
    this.close();
    for (const saved of this.recent.values()) window.clearTimeout(saved.expiry);
    this.recent.clear();
  }
}

class Stage extends Component {
  private win = this.doc.defaultView ?? window;
  private prior = this.doc.activeElement as HTMLElement | null;
  private unloaded = false;
  private exiting = false;
  private root!: HTMLElement;
  private header!: HTMLElement;
  private aa!: HTMLButtonElement;
  private clock!: HTMLButtonElement;
  private counter!: HTMLButtonElement;
  private locked = false;
  private lockButton!: HTMLButtonElement;
  private watch!: ReturnType<typeof timer>;
  private frame!: HTMLElement;
  private prev!: HTMLButtonElement;
  private next!: HTMLButtonElement;
  private zen!: HTMLElement;
  private preview!: HTMLElement;
  private progress!: HTMLElement;
  private menu!: HTMLElement;
  private drawer!: HTMLElement;
  private active?: HTMLElement;
  private hideId = 0;
  private confirmId = 0;
  private requestExit!: () => void;
  private cancelExit!: () => void;
  private exitButton?: HTMLButtonElement;
  private unsavedDialog?: HTMLElement;
  private resizeId = 0;
  private noteValues = new Map<string, string>();
  private noteSaved = new Map<string, string>();
  private noteLabels = new Map<string, string>();
  private noteTimers = new Map<string, number>();
  private noteSavePromises = new Map<string, Promise<void>>();
  private noteViews = new Map<string, { owner: Component; value: string }>();
  private noteConflicts = new Set<string>();
  private editingNote = false;
  private notePopup?: HTMLElement;
  private notePopupInput?: HTMLTextAreaElement;
  private notePopupStatus?: HTMLElement;
  private notePopupId?: string;
  private notePopupBox?: HTMLElement;
  private notePopupPosition?: { left: number; top: number };
  private notePopupReturnFocus = false;
  private rendering?: Component;
  private groups?: HTMLElement[][];
  private pages: Block[][] = [];
  private index = 0;
  private mode: Mode = 'hybrid';
  private content?: HTMLElement;

  constructor(private app: App, private file: TFile, private source: string,
    private doc: Document, private resume: Resume | undefined, private prefs: Options,
    private close: (state?: Resume) => void) { super(); }

  override onload() {
    const t = messages();
    this.root = this.doc.body.createDiv('stage-mode-overlay');
    this.register(() => {
      this.unloaded = true;
      for (const id of [this.hideId, this.confirmId, this.resizeId, ...this.noteTimers.values()]) this.win.clearTimeout(id);
      this.noteTimers.clear();
      if (this.notePopupId && this.notePopupInput) this.noteValues.set(this.notePopupId, this.notePopupInput.value);
      this.dismissUnsavedDialog();
      void this.flushNotes();
      this.rendering = undefined;
      this.closeReader = undefined;
      this.editingNote = false;
      this.notePopup = this.notePopupInput = this.notePopupStatus = this.notePopupBox = undefined;
      this.notePopupId = undefined;
      this.root.remove();
      this.prior?.focus?.({ preventScroll: true });
    });
    this.header = this.root.createEl('header');
    this.aa = button(this.header, 'Aa', () => this.locked && this.prefs.appearance ? this.lock(false) : this.panel(this.menu));
    this.clock = button(this.header, '', () => {});
    this.counter = button(this.header, '…', () => this.panel(this.drawer));
    this.frame = this.root.createDiv('sm-frame');
    this.prev = button(this.frame, '‹', () => this.step(-1));
    this.next = button(this.frame, '›', () => this.step(1));
    this.zen = this.root.createDiv('sm-zen');
    this.preview = this.root.createDiv('sm-preview');
    this.progress = this.root.createDiv('sm-progress');
    this.menu = this.root.createDiv('sm-menu');
    this.drawer = this.root.createDiv('sm-drawer');
    this.menu.id = 'sm-menu';
    this.menu.tabIndex = -1;
    this.menu.setAttribute('role', 'dialog');
    this.menu.setAttribute('aria-modal', 'true');
    const menuTitle = this.menu.createSpan({ cls: 'sm-sr-only', text: t.displayAndTalk });
    menuTitle.id = 'sm-menu-title';
    this.menu.setAttribute('aria-labelledby', menuTitle.id);
    this.drawer.id = 'sm-drawer';
    this.drawer.tabIndex = -1;
    this.drawer.setAttribute('role', 'dialog');
    this.drawer.setAttribute('aria-modal', 'true');
    this.drawer.setAttribute('aria-labelledby', 'sm-drawer-title');
    this.aa.setAttribute('aria-controls', this.menu.id);
    this.aa.setAttribute('aria-expanded', 'false');
    this.counter.setAttribute('aria-controls', this.drawer.id);
    this.counter.setAttribute('aria-expanded', 'false');

    const fm = this.app.metadataCache.getFileCache(this.file)?.frontmatter;
    this.registerDomEvent(this.win, 'pagehide', () => {
      if (Array.from(this.noteValues.keys()).some(id => this.noteDirty(id)))
        void this.flushNotes().finally(() => this.close());
      else this.close();
    });
    this.root.tabIndex = -1;
    this.root.focus();
    this.preview.hidden = true;
    this.menu.hidden = this.drawer.hidden = true;
    this.idle();
    const durationValue: unknown = fm?.duration;
    const rawDuration = typeof durationValue === 'string' ? durationValue.trim().replace(',', '.') : durationValue;
    const seconds = (typeof rawDuration === 'string' && rawDuration !== '') || typeof rawDuration === 'number' ?
      Math.round(Number(rawDuration) * 60) : NaN;
    const duration = Number.isFinite(seconds) && seconds >= 0 ? seconds : 0;
    setIcon(this.prev, 'chevron-left');
    setIcon(this.next, 'chevron-right');
    this.prev.classList.add('sm-left');
    this.next.classList.add('sm-right');
    // Visually hidden text names the buttons without an aria-label, whose hover
    // tooltip Obsidian would show (and strand when elements are removed).
    this.prev.createSpan({ cls: 'sm-sr-only', text: t.prevPage });
    this.next.createSpan({ cls: 'sm-sr-only', text: t.nextPage });
    this.clock.classList.add('sm-clock');
    this.watch = timer(this, this.clock, duration, this.resume?.timer,
      () => this.locked && this.prefs.reset, () => {}, this.prefs.warning, this.prefs.clock);
    if (this.prefs.awake) keepAwake(this, this.doc);
    button(this.zen, t.outline, () => this.panel(this.drawer));
    const exit = button(this.zen, '', () => this.requestExit());
    const exitLabel = exit.createSpan({ cls: 'sm-exit-label', text: t.exit });
    exitLabel.dataset.confirm = t.exitConfirm;
    this.cancelExit = () => {
      this.win.clearTimeout(this.confirmId);
      this.confirmId = 0;
      exit.classList.remove('is-confirming');
      exitLabel.textContent = t.exit;
    };
    this.requestExit = () => {
      if (this.unsavedDialog) return this.dismissUnsavedDialog();
      if (this.editingNote) return this.closeNoteEditor();
      if (this.closeReader) return this.closeReader();
      if (this.active) return this.panel();
      if (this.locked && this.prefs.exit) {
        new Notice(this.prefs.appearance ? t.unlockTopLeft : t.unlockInMenu);
        return;
      }
      if (this.confirmId && !this.zen.hidden) {
        if (this.exiting) return;
        this.exiting = true;
        this.cancelExit();
        const state = { ...this.snapshot(this.watch.read()), prefs: this.prefs };
        return void this.flushNotes().then(() => {
          this.exiting = false;
          if (this.unloaded) return;
          const unsaved = this.unsavedNoteIds();
          if (unsaved.length) this.showUnsavedDialog(unsaved, state);
          else this.close(state);
        });
      }
      this.win.clearTimeout(this.confirmId);
      this.zen.hidden = false;
      this.idle();
      exit.classList.add('is-confirming');
      exitLabel.textContent = t.exitConfirm;
      this.confirmId = this.win.setTimeout(this.cancelExit, 3000);
    };
    const icons = ['list', 'log-out'];
    Array.from(this.zen.children).forEach((item, i) => {
      const icon = this.doc.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      setIcon(icon, icons[i]);
      item.prepend(icon);
    });
    this.mode = setupMenu(this.root, this.menu, fm?.breaks, (mode, rerender, relayout) => {
      this.mode = mode;
      if (rerender) void this.render();
      // Repeated A+/A− taps would each measure the whole manuscript; paginate once they settle.
      else if (relayout) this.reflow(150);
    });
    this.tools();
    this.lock(this.prefs.lock);
    if (Platform.isMobile) {
      const root = this.root;
      const requestExit = () => this.requestExit();
      let closing = false;
      const modal = new class extends Modal {
        override onOpen() {
          this.containerEl.addClass('stage-mode-modal');
          this.containerEl.append(root);
        }
        override close() {
          if (closing) super.close();
          else requestExit();
        }
      }(this.app);
      this.register(() => { closing = true; modal.close(); });
      modal.open();
      this.root.focus();
      this.hideNavigation();
    }
    this.inputs();
    void this.render();
  }

  private hideNavigation() {
    // Obsidian's scroll-to-fullscreen hook also updates native mobile navigation bars.
    const nav = (this.app as App & {
      mobileNavbar?: { hideNavigation?: () => void; restoreNavigation?: () => void };
    }).mobileNavbar;
    if (!Platform.isMobile || typeof nav?.hideNavigation !== 'function' ||
        typeof nav.restoreNavigation !== 'function') return;

    const body = this.doc.body;
    const hidden = () => body.classList.contains('is-hidden-nav');
    const hide = () => {
      try { nav.hideNavigation?.(); } catch { /* ignore internal API changes */ }
    };
    const wasHidden = hidden();
    if (!wasHidden) hide();
    if (!hidden()) return;

    // Block Obsidian from briefly showing native iOS bars before the observer can re-hide them.
    const hadOwn = Object.prototype.hasOwnProperty.call(nav, 'restoreNavigation');
    const originalRestore = nav.restoreNavigation;
    const suppressRestore = () => {};
    try { Reflect.set(nav, 'restoreNavigation', suppressRestore); } catch { /* use observer alone */ }

    // Fallback if Obsidian toggles the class directly without calling restoreNavigation().
    const observer = new MutationObserver(() => {
      if (!hidden()) hide();
    });
    observer.observe(body, { attributes: true, attributeFilter: ['class'] });
    this.register(() => {
      observer.disconnect();
      try {
        // Leave a newer hook installed by Obsidian or another plugin intact.
        if (nav.restoreNavigation === suppressRestore) {
          if (hadOwn) Reflect.set(nav, 'restoreNavigation', originalRestore);
          else Reflect.deleteProperty(nav, 'restoreNavigation');
        }
        if (!wasHidden) nav.restoreNavigation?.();
      } catch { /* ignore internal API changes */ }
    });
  }

  private tools() {
    const t = messages();
    const row = (label: string) => {
      this.menu.createDiv({cls:'sm-label', text:label});
      return this.menu.createDiv('sm-actions');
    };
    const actions = row(t.presentation);
    this.lockButton = button(actions, t.lock, () => { this.panel(); this.lock(!this.locked); });
    const details = this.menu.createEl('details');
    details.createEl('summary', {text:t.sessionOptions});
    const labels = clockLabels();
    for (const key of keys) {
      if (['lock','awake'].includes(key)) continue;
      if (key === 'clock') {
        const row = details.createDiv('sm-clock-row');
        const label = row.createSpan({cls:'sm-clock-label', text:switchLabel('clock')[0]});
        label.id = 'sm-clock-mode-label';
        const group = row.createDiv('sm-clock-modes');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-labelledby', label.id);
        const sync = () => modes.forEach(([mode, item]) => item.setAttribute('aria-pressed', String(this.prefs.clock === mode)));
        const modes = (['timer', 'time', 'off'] as ClockMode[]).map(mode => {
          const item = button(group, labels[mode], () => {
            this.prefs.clock = mode;
            sync();
            this.applyClock();
          });
          return [mode, item] as const;
        });
        sync();
        continue;
      }
      const item = button(details, switchLabel(key)[0], () => {
        this.prefs[key] = !this.prefs[key];
        item.setAttribute('aria-pressed', String(this.prefs[key]));
        if (key === 'appearance' || key === 'reset' || key === 'exit') {
          if (this.locked && this.prefs.appearance) this.panel();
          this.lock(this.locked);
        }
        if (['appearance','links','reset','exit'].includes(key)) return;
        if (key === 'progress') { this.progress.hidden = !this.prefs.progress; return; }
        if (key === 'bibleZoom') {
          if (this.content) setBibleZoom(this.content, this.prefs.bibleZoom);
          return;
        }
        if (['autoBible','cues','notes'].includes(key)) void this.render();
        else this.layout();
      });
      item.dataset.on = t.on;
      item.dataset.off = t.off;
      item.setAttribute('aria-pressed', String(this.prefs[key]));
    }
  }

  private applyClock() {
    this.watch.setMode(this.prefs.clock);
    this.clock.hidden = this.prefs.clock === 'off';
    // No title attribute: its hover hint is the same tooltip class of problem as
    // aria-labels, and the pill's accessible name already carries the reset hint.
    this.clock.removeAttribute('title');
  }

  private lock(on: boolean) {
    const t = messages();
    this.locked = on;
    this.cancelExit();
    this.lockButton.textContent = on ? t.unlock : t.lock;
    const protectedMenu = on && this.prefs.appearance;
    this.aa.empty();
    if (protectedMenu) setIcon(this.aa, 'lock');
    else {
      this.aa.createSpan({ text: 'Aa' });
      this.aa.createSpan({cls:'sm-caret'});
    }
    // Hidden text names the button instead of an aria-label (hover tooltip).
    this.aa.createSpan({ cls: 'sm-sr-only',
      text: protectedMenu ? t.unlockTalk : t.displayAndTalk });
    this.aa.removeAttribute('aria-label');
    this.clock.removeAttribute('title');
    this.watch.refresh();
    this.syncExitButton();
  }

  private syncExitButton() {
    if (!this.exitButton) return;
    const t = messages();
    const locked = this.locked && this.prefs.exit;
    this.exitButton.textContent = locked ? t.exitLocked : t.exitPrompt;
    this.exitButton.classList.toggle('is-locked', locked);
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
    this.closeReader?.();
    // Capture before the old DOM is detached, including across rapid view changes.
    if (this.groups) this.resume = this.snapshot(this.watch.read());
    // An open note popup intentionally survives a re-render: it is a child of root,
    // outside the rendering content replaced below. applyNotes re-points it at the
    // recreated note box, and layout stays deferred while editing.
    if (this.rendering) this.removeChild(this.rendering);
    for (const view of this.noteViews.values()) this.removeChild(view.owner);
    this.noteViews.clear();
    const owner = this.rendering = this.addChild(new Component());
    this.prev.disabled = this.next.disabled = true;
    this.groups = undefined;
    const el = this.content = this.frame.createDiv('markdown-rendered markdown-preview-view stage-mode-content sm-measuring');
    owner.register(() => el.remove());
    try {
      // Static callouts should show the last edit even if the user disabled
      // editing while the vault was still writing it.
      if (!this.prefs.notes && (this.noteSavePromises.size || this.noteTimers.size)) {
        await this.flushNotes();
        if (this.rendering !== owner) return;
      }
      const loadScripture = scriptureLoader(this.app, this.file.path, owner);
      const defs = new Map<string, ReturnType<typeof noteDefs>[number]>();
      if (this.prefs.notes) {
        for (const def of noteDefs(this.source)) if (!defs.has(def.id)) defs.set(def.id, def);
      }
      const seenNotes = new Set<string>();
      for (const chunk of sections(this.source, this.mode)) {
        const group = el.createDiv('sm-section');
        await MarkdownRenderer.render(this.app, chunk, group, this.file.path, owner);
        if (this.rendering !== owner) return;
        cards(group, this.prefs);
        await loadScripture(group);
        if (this.rendering !== owner) return;
        await this.applyNotes(group, owner, defs, seenNotes);
        if (this.rendering !== owner) return;
      }
      // Pagination only needs each image's size. Decoding every photo up front costs seconds
      // and a lot of memory on older devices; hidden pages decode when they are shown.
      const images = Array.from(el.querySelectorAll('img'), img => {
        img.loading = 'eager';
        img.decoding = 'async';
        return img.complete ? undefined : new Promise<void>(resolve => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        });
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
      new Notice(messages().renderFailed);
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
    const marker = this.doc.createComment('Bible passage');
    card.replaceWith(marker);
    content.hidden = true;
    const reader = this.frame.createDiv('stage-mode-content markdown-rendered markdown-preview-view sm-reader');
    reader.append(card);
    this.root.classList.add('sm-reading-mode');
    this.clock.hidden = false;
    const startedWithClockOff = this.prefs.clock === 'off';
    const wasRunning = this.watch.read().running;
    if (startedWithClockOff) {
      this.watch.setMode('timer');
      this.clock.removeAttribute('title');
    }
    reader.tabIndex = -1;
    reader.focus({preventScroll:true});
    this.closeReader = () => {
      this.closeReader = undefined;
      marker.replaceWith(card);
      reader.remove();
      this.root.classList.remove('sm-reading-mode');
      if (startedWithClockOff && this.prefs.clock === 'off' && !wasRunning && this.watch.read().running) {
        this.watch.stop();
      }
      this.applyClock();
      content.hidden = false;
      content.scrollTop = scroll;
      this.root.focus({preventScroll:true});
      if (this.pendingLayout) {
        this.pendingLayout = false;
        this.layout();
      }
    };
  }

  private usesTouchLayout() {
    return !!this.win.matchMedia?.('(pointer: coarse), (max-width: 820px)').matches;
  }

  private visibleViewportHeight() {
    const viewport = this.win.visualViewport;
    if (!viewport || (viewport.scale ?? 1) > 1.01 || viewport.height <= 0) return this.win.innerHeight;
    return viewport.height;
  }

  private viewportBaseline = 0;
  private viewportBaselineWidth = 0;

  // Full (keyboard-closed) viewport height. Android shrinks innerHeight together
  // with the visual viewport when the keyboard opens, so the full height must be
  // remembered across a focused textarea; a width change (rotation, window resize)
  // or an unfocused moment re-baselines it.
  private baselineViewportHeight() {
    const candidate = Math.max(this.win.innerHeight, this.visibleViewportHeight());
    if (this.win.innerWidth !== this.viewportBaselineWidth) {
      this.viewportBaselineWidth = this.win.innerWidth;
      this.viewportBaseline = candidate;
    } else if (this.doc.activeElement?.matches('textarea.sm-note-input')) {
      this.viewportBaseline = Math.max(this.viewportBaseline, candidate);
    } else {
      this.viewportBaseline = candidate;
    }
    return this.viewportBaseline;
  }

  private safeInsets() {
    const style = this.win.getComputedStyle(this.root);
    const px = (value: string) => parseFloat(value) || 0;
    return {
      top: px(style.paddingTop),
      right: px(style.paddingRight),
      bottom: px(style.paddingBottom),
      left: px(style.paddingLeft)
    };
  }

  private plainNoteLabel(raw: string): string {
    return raw
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/~~([^~]+)~~/g, '$1')
      .replace(/==([^=]+)==/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .trim() || messages().notesDefaultLabel;
  }

  private growNote(area: HTMLTextAreaElement) {
    // Keep the popup inside the area that neither safe areas nor the keyboard can cover.
    const popup = area.closest<HTMLElement>('.sm-note-popup');
    const bounds = this.notePopupBounds(0, 0);
    const ceiling = Math.max(110, bounds.bottomLimit - bounds.minY - 8);
    if (popup) popup.setCssProps({ 'max-height': ceiling + 'px' });
    let overhead = 112;
    if (popup) {
      const headEl = popup.querySelector<HTMLElement>('.sm-note-head');
      const actionsEl = popup.querySelector<HTMLElement>('.sm-note-actions');
      const headRect = headEl?.getBoundingClientRect();
      const actionsRect = actionsEl?.getBoundingClientRect();
      const head = headRect?.height ?? 0;
      const actions = actionsRect?.height ?? 0;
      const popupStyle = this.win.getComputedStyle(popup);
      const areaStyle = this.win.getComputedStyle(area);
      const sameRow = !!(headRect && actionsRect &&
        headRect.top < actionsRect.bottom && actionsRect.top < headRect.bottom);
      const chrome = sameRow
        ? Math.max(head, actions) + (parseFloat(popupStyle.rowGap) || 0)
        : head + actions + (actionsEl ? (parseFloat(this.win.getComputedStyle(actionsEl).marginTop) || 0) : 0);
      overhead = chrome
        + (parseFloat(popupStyle.paddingTop) || 0) + (parseFloat(popupStyle.paddingBottom) || 0)
        + (parseFloat(popupStyle.borderTopWidth) || 0) + (parseFloat(popupStyle.borderBottomWidth) || 0)
        + (parseFloat(areaStyle.marginTop) || 0) + (parseFloat(areaStyle.marginBottom) || 0);
    }
    const max = Math.max(36, Math.floor(ceiling - overhead));
    area.setCssProps({ height: '' });
    area.setCssProps({ height: Math.min(area.scrollHeight + 2, max) + 'px' });
  }

  private notePopupBounds(width: number, height: number) {
    const visible = this.visibleViewportHeight();
    const full = this.baselineViewportHeight();
    const inset = Math.max(0, full - visible);
    const safe = this.safeInsets();
    // On touch devices the visual viewport does not shrink reliably for the
    // on-screen keyboard (iOS overlays it), so reserve the larger of the measured
    // inset and a conservative share of the full height. Taking the bottom limit
    // against the visible height too keeps Android correct: there both heights
    // shrink together, the keyboard sits below the layout viewport, and the whole
    // visible area is usable (no double subtraction).
    const covered = this.usesTouchLayout() ? Math.max(inset, Math.round(full * .55)) : 0;
    const bottomLimit = Math.min(visible, full - covered);
    const minX = safe.left + 8;
    const minY = safe.top + 8;
    return {
      minX, minY, bottomLimit,
      maxX: Math.max(minX, this.win.innerWidth - safe.right - width - 8),
      maxY: Math.max(minY, bottomLimit - height - 8)
    };
  }

  private placeNotePopup(popup: HTMLElement) {
    const rect = popup.getBoundingClientRect();
    const bounds = this.notePopupBounds(rect.width, rect.height);
    const saved = this.notePopupPosition;
    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
    const left = clamp(saved ? saved.left : rect.left, bounds.minX, bounds.maxX);
    const top = clamp(saved ? saved.top : rect.top, bounds.minY, bounds.maxY);
    popup.classList.add('is-placed');
    popup.setCssProps({ left: left + 'px', top: top + 'px' });
    this.notePopupPosition = { left, top };
  }

  private reclampNotePopup() {
    const popup = this.notePopup?.querySelector<HTMLElement>('.sm-note-popup');
    if (popup) this.placeNotePopup(popup);
  }

  private openNoteEditor(id: string, box: HTMLElement, returnFocus = false) {
    if (this.editingNote || this.exiting || !this.prefs.notes) return;
    const label = this.noteLabels.get(id) ?? id;
    const layer = this.root.createDiv('sm-note-layer');
    const backdrop = layer.createDiv('sm-note-backdrop');
    const popup = layer.createDiv('sm-note-popup');
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    const head = popup.createDiv('sm-note-head');
    const icon = this.doc.createElement('span');
    icon.className = 'sm-note-icon';
    icon.setAttribute('aria-hidden', 'true');
    setIcon(icon, 'pencil');
    const title = this.doc.createElement('span');
    title.className = 'sm-note-title';
    title.id = 'sm-note-popup-title';
    title.textContent = label;
    popup.setAttribute('aria-labelledby', title.id);
    const status = this.doc.createElement('span');
    status.className = 'sm-note-status';
    status.textContent = box.querySelector('.sm-note-status')?.textContent ?? '';
    head.append(icon, title, status);
    const input = this.doc.createElement('textarea');
    input.className = 'sm-note-input';
    input.rows = 3;
    input.value = this.noteValues.get(id) ?? '';
    input.placeholder = '…';
    input.setAttribute('aria-labelledby', title.id);
    popup.append(input);
    const actions = popup.createDiv('sm-note-actions');
    button(actions, messages().done, () => this.closeNoteEditor()).classList.add('sm-note-done');

    this.notePopup = layer;
    this.notePopupInput = input;
    this.notePopupStatus = status;
    this.notePopupId = id;
    this.notePopupBox = box;
    this.notePopupReturnFocus = returnFocus;
    this.editingNote = true;
    this.syncInert();
    this.prev.disabled = this.next.disabled = true;
    box.classList.add('sm-note-open');

    input.addEventListener('input', () => {
      this.noteValues.set(id, input.value);
      this.growNote(input);
      this.reclampNotePopup();
      this.pendingLayout = true;
      if (this.noteConflicts.has(id)) return;
      if (normalizeNoteValue(input.value) === (this.noteSaved.get(id) ?? '')) {
        const pending = this.noteTimers.get(id);
        if (pending !== undefined) { this.win.clearTimeout(pending); this.noteTimers.delete(id); }
        this.setNoteStatus(id, '');
      } else {
        this.scheduleNote(id);
      }
    });
    popup.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        this.closeNoteEditor();
      }
    });
    backdrop.addEventListener('click', e => {
      e.preventDefault();
      this.closeNoteEditor();
    });
    head.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const rect = popup.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const startLeft = rect.left;
      const startTop = rect.top;
      popup.classList.add('is-dragging');
      try { head.setPointerCapture(e.pointerId); } catch { /* pointer capture unavailable */ }
      const move = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        const current = popup.getBoundingClientRect();
        const bounds = this.notePopupBounds(current.width, current.height);
        const left = Math.min(Math.max(startLeft + ev.clientX - startX, bounds.minX), bounds.maxX);
        const top = Math.min(Math.max(startTop + ev.clientY - startY, bounds.minY), bounds.maxY);
        popup.classList.add('is-placed');
        popup.setCssProps({ left: left + 'px', top: top + 'px' });
        this.notePopupPosition = { left, top };
      };
      const end = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        popup.classList.remove('is-dragging');
        head.removeEventListener('pointermove', move);
        head.removeEventListener('pointerup', end);
        head.removeEventListener('pointercancel', end);
        try { head.releasePointerCapture(e.pointerId); } catch { /* already released */ }
      };
      head.addEventListener('pointermove', move);
      head.addEventListener('pointerup', end);
      head.addEventListener('pointercancel', end);
    });
    this.growNote(input);
    this.placeNotePopup(popup);
    input.focus({ preventScroll: true });
    // The keyboard arrives after focus; re-clamp once the viewport settles. The
    // visual-viewport events in applyViewport re-clamp during the slide itself.
    this.win.requestAnimationFrame(() => {
      if (this.notePopupId === id) this.placeNotePopup(popup);
    });
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }

  private closeNoteEditor() {
    const layer = this.notePopup;
    if (!layer) return;
    const id = this.notePopupId!;
    const box = this.notePopupBox;
    const input = this.notePopupInput;
    const returnFocus = this.notePopupReturnFocus;
    const value = input?.value ?? this.noteValues.get(id) ?? '';
    layer.remove();
    this.notePopup = this.notePopupStatus = this.notePopupBox = undefined;
    this.notePopupInput = undefined;
    this.notePopupId = undefined;
    this.notePopupReturnFocus = false;
    this.editingNote = false;
    this.syncInert();
    box?.classList.remove('sm-note-open');
    this.updateScroll();
    this.applyViewport();
    const pending = this.noteTimers.get(id);
    if (pending !== undefined) { this.win.clearTimeout(pending); this.noteTimers.delete(id); }
    this.noteValues.set(id, value);
    if (!this.noteConflicts.has(id)) {
      if (normalizeNoteValue(value) !== (this.noteSaved.get(id) ?? '')) void this.saveNote(id);
      else this.setNoteStatus(id, '');
    }
    if (box) void this.previewNote(id, box, value);
    if (returnFocus && box?.isConnected) box.focus({ preventScroll: true });
  }

  private keyboardInset() {
    // Pinch zoom is not a keyboard: visibleViewportHeight falls back to innerHeight then.
    return Math.max(0, this.baselineViewportHeight() - this.visibleViewportHeight());
  }

  private viewportKey = '';

  private reflow(delay = 200) {
    this.win.clearTimeout(this.resizeId);
    this.resizeId = this.win.setTimeout(() => this.layout(), delay);
  }

  private applyViewport() {
    const viewport = this.win.visualViewport;
    const zoomed = !!viewport && (viewport.scale ?? 1) > 1.01;
    const height = this.visibleViewportHeight();
    // iOS anchors fixed elements to the visual viewport, so the engine already applies
    // offsetTop there; adding it again would push the overlay down behind the keyboard.
    const top = viewport && !zoomed && !Platform.isIosApp ? viewport.offsetTop : 0;
    // Viewport events fire every frame while the keyboard slides or the page pans. Writing
    // the inherited properties again would restyle the whole manuscript each time.
    const key = height + ',' + top;
    if (key !== this.viewportKey) {
      this.viewportKey = key;
      this.root.setCssProps({
        '--sm-vv-height': `${height}px`,
        '--sm-vv-top': `${top}px`,
      });
    }
    // On touch layouts the measured inset alone misses iOS (its visual viewport
    // barely changes), so an open note popup counts as keyboard-open there too.
    const keyboard = this.keyboardInset() > 120 || (this.editingNote && this.usesTouchLayout());
    if (keyboard !== this.root.classList.contains('sm-keyboard')) this.root.classList.toggle('sm-keyboard', keyboard);
    if (this.editingNote) {
      if (this.notePopupInput) this.growNote(this.notePopupInput);
      this.reclampNotePopup();
    }
  }

  private async previewNote(id: string, box: HTMLElement, value: string) {
    const normalized = normalizeNoteValue(value);
    const previous = this.noteViews.get(id);
    // Compare the latest requested preview, including renders still in flight.
    // Reverting an edit must supersede a slow render of the intermediate text.
    if (!box.isConnected || previous?.value === normalized) {
      if (this.pendingLayout && !this.editingNote) this.layout();
      return;
    }
    const view = this.doc.createElement('div');
    view.className = 'sm-note-view markdown-rendered';
    view.setAttribute('aria-hidden', 'true');
    const owner = this.addChild(new Component());
    this.noteViews.set(id, { owner, value: normalized });
    if (previous) this.removeChild(previous.owner);
    try {
      await MarkdownRenderer.render(this.app, normalized, view, this.file.path, owner);
    } catch (error) {
      console.error(error);
      view.textContent = normalized;
    }
    if (!box.isConnected || this.noteViews.get(id)?.owner !== owner) return;
    const old = box.querySelector('.sm-note-view');
    if (old) old.replaceWith(view);
    else box.append(view);
    if (this.groups) this.layout();
  }

  private setNoteStatus(id: string, text: string) {
    for (const box of this.content?.querySelectorAll<HTMLElement>('[data-sm-note]') ?? [])
      if (box.dataset.smNote === id) {
        const status = box.querySelector('.sm-note-status');
        if (status) status.textContent = text;
      }
    if (this.notePopupId === id && this.notePopupStatus) this.notePopupStatus.textContent = text;
  }

  private async applyNotes(group: HTMLElement, owner: Component,
      defs: Map<string, ReturnType<typeof noteDefs>[number]>, seen: Set<string>) {
    if (!this.prefs.notes) return;
    for (const callout of Array.from(group.querySelectorAll<HTMLElement>('.callout[data-callout]'))) {
      const match = /^notiz-([\p{L}\p{N}_-]+)$/iu.exec(callout.dataset.callout ?? '');
      // Only a box in the manuscript can own a writable ID, never a transclusion.
      if (!match || callout.parentElement?.closest('.internal-embed,.markdown-embed,.sm-verses,.callout')) continue;
      const id = match[1].toLowerCase();
      if (seen.has(id)) continue;
      seen.add(id);
      const def = defs.get(id);
      if (!def) continue;
      const label = this.plainNoteLabel(def.label);
      this.noteLabels.set(id, label);
      if (!this.noteValues.has(id)) {
        this.noteValues.set(id, def.initial);
        this.noteSaved.set(id, def.initial);
      }
      // A conflict clears when the box text is back in sync with the file (e.g.
      // reverted while editing after an outside change was detected).
      if (this.noteConflicts.has(id) &&
          normalizeNoteValue(def.initial) === normalizeNoteValue(this.noteValues.get(id) ?? '')) {
        this.noteConflicts.delete(id);
        this.noteSaved.set(id, normalizeNoteValue(def.initial));
      }
      const box = this.doc.createElement('div');
      box.className = 'sm-note';
      box.dataset.smNote = id;
      box.tabIndex = 0;
      box.setAttribute('role', 'button');
      const head = this.doc.createElement('div');
      head.className = 'sm-note-head';
      const icon = this.doc.createElement('span');
      icon.className = 'sm-note-icon';
      icon.setAttribute('aria-hidden', 'true');
      setIcon(icon, 'pencil');
      const title = this.doc.createElement('span');
      title.className = 'sm-note-title';
      title.id = 'sm-note-title-' + id;
      title.textContent = label;
      box.setAttribute('aria-labelledby', title.id);
      const status = this.doc.createElement('span');
      status.className = 'sm-note-status';
      if (this.noteConflicts.has(id)) status.textContent = messages().notSavedConflict;
      else if (normalizeNoteValue(this.noteValues.get(id) ?? '') !== this.noteSaved.get(id)) status.textContent = '…';
      head.append(icon, title, status);
      box.append(head);
      owner.registerDomEvent(box, 'click', e => {
        if (this.elementOf(e.target)?.closest('a')) return;
        if (this.win.getSelection()?.toString()) return; // let the user select and copy rendered text
        this.openNoteEditor(id, box);
      });
      owner.registerDomEvent(box, 'keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        this.openNoteEditor(id, box, true);
      });
      callout.replaceWith(box);
      // A re-render recreated the boxes under an open popup: point the popup at
      // the live box so closing previews and outlines the right element.
      if (this.editingNote && this.notePopupId === id) {
        this.notePopupBox?.classList.remove('sm-note-open');
        this.notePopupBox = box;
        box.classList.add('sm-note-open');
      }
      await this.previewNote(id, box, this.noteValues.get(id) ?? '');
      if (this.rendering !== owner) return;
    }
  }

  private scheduleNote(id: string) {
    if (this.unloaded || this.noteConflicts.has(id)) return;
    this.setNoteStatus(id, '…');
    const old = this.noteTimers.get(id);
    if (old !== undefined) this.win.clearTimeout(old);
    this.noteTimers.set(id, this.win.setTimeout(() => { void this.saveNote(id); }, 600));
  }

  private saveNote(id: string): Promise<void> {
    const existing = this.noteSavePromises.get(id);
    if (existing) return existing;
    let promise: Promise<void> = Promise.resolve();
    promise = (async () => {
      try { await this.persistNote(id); }
      finally { if (this.noteSavePromises.get(id) === promise) this.noteSavePromises.delete(id); }
    })();
    this.noteSavePromises.set(id, promise);
    return promise;
  }

  private async persistNote(id: string) {
    const pending = this.noteTimers.get(id);
    if (pending !== undefined) { this.win.clearTimeout(pending); this.noteTimers.delete(id); }
    if (this.noteConflicts.has(id)) return;
    const value = normalizeNoteValue(this.noteValues.get(id) ?? '');
    const saved = this.noteSaved.get(id) ?? '';
    if (value === saved) { this.setNoteStatus(id, ''); return; }
    let outcome: string = 'missing';
    try {
      await this.app.vault.process(this.file, data => {
        const def = noteDefs(data).find(item => item.id === id);
        if (!def) { outcome = 'missing'; return data; }
        if (def.initial === value) { outcome = 'saved'; return data; }
        if (def.initial !== saved) { outcome = 'conflict'; return data; }
        outcome = 'saved';
        return writeNoteBody(data, def, value);
      });
    } catch (error) {
      console.error(error);
      this.setNoteStatus(id, messages().saveFailed);
      return;
    }
    if (outcome === 'saved') {
      this.noteSaved.set(id, value);
      this.source = replaceNoteBody(this.source, id, value) ?? this.source;
      if (!this.unloaded) {
        if (normalizeNoteValue(this.noteValues.get(id) ?? '') !== value) this.scheduleNote(id);
        else this.setNoteStatus(id, messages().saved);
      }
      return;
    }
    const t = messages();
    this.noteConflicts.add(id);
    if (!this.unloaded) {
      this.setNoteStatus(id, outcome === 'missing' ? t.notSavedMissing : t.notSavedConflict);
      new Notice(t.noteConflictNotice(this.noteLabels.get(id) ?? id));
    }
  }

  private noteDirty(id: string): boolean {
    // The session switch controls new edits. Existing drafts still need saving
    // or an explicit discard, including when a conflict prevents writing.
    return normalizeNoteValue(this.noteValues.get(id) ?? '') !== (this.noteSaved.get(id) ?? '');
  }

  private unsavedNoteIds(): string[] {
    return Array.from(this.noteValues.keys()).filter(id => this.noteDirty(id));
  }

  private dismissUnsavedDialog() {
    if (!this.unsavedDialog) return;
    this.unsavedDialog.remove();
    this.unsavedDialog = undefined;
    this.syncInert();
    if (!this.unloaded) this.root.focus({ preventScroll: true });
  }

  private showUnsavedDialog(ids: string[], state: Resume) {
    this.dismissUnsavedDialog();
    const layer = this.root.createDiv('sm-note-layer sm-unsaved-layer');
    layer.createDiv('sm-note-backdrop').addEventListener('click', () => this.dismissUnsavedDialog());
    const dialog = layer.createDiv('sm-unsaved-dialog');
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    const t = messages();
    const title = dialog.createDiv({ cls: 'sm-unsaved-title', text: t.unsavedTitle });
    title.id = 'sm-unsaved-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const names = ids.map(id => `"${this.noteLabels.get(id) ?? id}"`).join(', ');
    const hasConflict = ids.some(id => this.noteConflicts.has(id));
    const plural = ids.length > 1;
    dialog.createEl('p', {
      cls: 'sm-unsaved-text',
      text: hasConflict ? t.unsavedConflictText(names, plural) : t.unsavedFailedText(names, plural)
    });
    const actions = dialog.createDiv('sm-unsaved-actions');
    const copy = button(actions, t.copyText, () => {
      const text = ids.map(id => {
        const label = this.noteLabels.get(id) ?? id;
        return `${label}:\n${this.noteValues.get(id) ?? ''}`;
      }).join('\n\n---\n\n');
      const clip = this.win.navigator?.clipboard;
      if (clip?.writeText) {
        void clip.writeText(text).then(
          () => new Notice(t.noteCopied),
          () => new Notice(t.copyFailed)
        );
      } else {
        new Notice(t.clipboardUnavailable);
      }
    });
    const back = button(actions, t.back, () => this.dismissUnsavedDialog());
    const discard = button(actions, t.discardExit, () => {
      // The unload handler flushes remaining drafts. Never retry discarded edits.
      this.noteValues.clear();
      this.dismissUnsavedDialog();
      this.close(state);
    });
    discard.classList.add('is-danger');
    copy.classList.add('is-secondary');
    back.classList.add('sm-note-done');
    this.unsavedDialog = layer;
    this.syncInert();
    back.focus({ preventScroll: true });
  }

  private async flushNotes() {
    for (const id of Array.from(this.noteValues.keys())) {
      const pending = this.noteTimers.get(id);
      if (pending !== undefined) { this.win.clearTimeout(pending); this.noteTimers.delete(id); }
      const existing = this.noteSavePromises.get(id);
      if (existing) await existing;
      if (this.noteDirty(id) && !this.noteConflicts.has(id)) await this.saveNote(id);
    }
  }

  private layout() {
    this.applyViewport();
    if (this.closeReader || this.editingNote) {
      this.pendingLayout = true;
      return;
    }
    if (!this.content || !this.groups) return;
    this.pendingLayout = false;
    const saved = this.resume ?? this.snapshot(this.watch.read());
    const old = this.pages[this.index]?.find(block => block.key === saved.key);
    this.resume = undefined;
    const key = saved.key;
    const hadPages = this.pages.length > 0;
    const ratio = this.index / Math.max(1, this.pages.length - 1);
    const el = this.content;
    el.classList.add('sm-measuring');
    el.scrollTop = 0;
    for (const group of this.groups) for (const node of group) node.classList.remove('sm-off');
    this.root.classList.toggle('sm-highlight', this.prefs.highlight);
    this.progress.hidden = !this.prefs.progress;
    this.applyClock();
    this.preview.hidden = !this.prefs.preview && !(this.prefs.biblePreview && el.querySelector('.sm-reading'));
    this.root.classList.toggle('sm-has-preview', !this.preview.hidden);
    this.pages = paginate(measure(this.groups, this.prefs.smart), this.mode, el.clientHeight);
    const all = this.pages.flat();
    const anchor = (old && all.find(b => b.el === old.el)) ?? all.find(b => b.key === key);
    for (const group of this.groups) for (const node of group) node.classList.add('sm-off');
    const t = messages();
    this.drawer.empty();
    let parent = '';
    const drawerTitle = this.drawer.createDiv({ cls: 'sm-label', text: t.outline });
    drawerTitle.id = 'sm-drawer-title';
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
      entry.createSpan({ text: prefix + (excerpt || '—') });
    });
    this.exitButton = button(this.drawer, t.exitPrompt, () => {
      this.panel();
      this.requestExit();
    });
    this.exitButton.addClass('sm-exit');
    this.syncExitButton();
    const last = this.pages.length - 1;
    const fallback = hadPages ? Math.round(ratio * last) : Math.min(saved.index, last);
    const pageIndex = anchor ? this.pages.findIndex(page => page.includes(anchor)) : fallback;
    this.go(pageIndex);
    if (anchor && this.pages[pageIndex].includes(anchor)) {
      el.scrollTop += anchor.el.getBoundingClientRect().top - el.getBoundingClientRect().top + saved.scroll;
      this.updateScroll();
    }
    el.classList.remove('sm-measuring');
  }

  private calloutTitle(el: Element): string {
    const inner = el.querySelector('.callout-title-inner');
    if (inner) return inner.textContent?.trim() ?? '';
    const title = el.querySelector('.callout-title');
    if (!title) return '';
    let text = '';
    for (const node of Array.from(title.childNodes)) {
      if (node.nodeType === 1 && (node as Element).classList.contains('sm-sr-only')) continue;
      text += node.textContent ?? '';
    }
    return text.trim();
  }

  private excerpt(block: Block) {
    const el = block.el;
    if (el.matches('.sm-note')) {
      const title = el.querySelector('.sm-note-title')?.textContent?.trim() ?? '';
      const body = el.querySelector('.sm-note-view')?.textContent?.trim() ?? '';
      return [title, body].filter(Boolean).join(' · ');
    }
    const bible = el.matches('.sm-bible') ? el : el.querySelector('.sm-bible');
    return (bible && this.calloutTitle(bible)) || el.textContent?.trim() ||
      el.querySelector('img')?.getAttribute('alt') || '';
  }

  private go(i: number, scroll = 0) {
    if (this.editingNote || !this.groups || !this.pages[i] || !this.content) return;
    for (const b of this.pages[this.index] ?? []) b.el.classList.add('sm-off');
    this.index = i;
    for (const b of this.pages[i]) b.el.classList.remove('sm-off');
    this.content.scrollTop = scroll === Infinity ? this.content.scrollHeight : scroll;
    const next = this.pages[i + 1];
    const reading = this.prefs.biblePreview && next?.map(({el}) =>
      el.matches('.sm-reading') ? el : el.querySelector('.sm-reading')).find(Boolean);
    const label = reading ? this.calloutTitle(reading) : '';
    const t = messages();
    this.preview.empty();
    if (label) {
      this.preview.createSpan({ text: t.upNext + ' · ' });
      const icon = this.preview.createSpan({ cls: 'sm-preview-icon', attr: { 'aria-hidden': 'true' } });
      setIcon(icon, 'book-open');
      this.preview.createSpan({ text: ' ' + (/^(?:lies|read)\s/i.test(label) ? label : t.readWord + label) });
    } else if (this.prefs.preview && next?.[0]) {
      this.preview.textContent = this.excerpt(next[0]).split('\n')[0];
    }
    this.counter.textContent = (i + 1) + ' / ' + this.pages.length;
    this.progress.setCssProps({ '--sm-complete': (100 * (i + 1) / this.pages.length) + '%' });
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
    this.prev.disabled = this.editingNote || (!this.index && el.scrollTop <= 0.5);
    this.next.disabled = this.editingNote || (this.index === this.pages.length - 1 && !more);
  }

  private step(direction: number) {
    if (this.editingNote) return;
    this.closeReader?.();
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

  private syncInert() {
    const blocked = !!(this.active || this.editingNote || this.unsavedDialog);
    for (const el of [this.header, this.frame, this.zen]) el.inert = blocked;
  }

  private elementOf(target: EventTarget | null): Element | null {
    const node = target as Node | null;
    if (!node) return null;
    return node.nodeType === 1 ? node as Element : node.parentElement;
  }

  private panel(target?: HTMLElement) {
    if (this.exiting && target) return;
    this.closeReader?.();
    if (this.editingNote) this.closeNoteEditor();
    const wasActive = this.active;
    this.active = target === this.active ? undefined : target;
    this.syncInert();
    this.menu.hidden = this.active !== this.menu;
    this.drawer.hidden = this.active !== this.drawer;
    this.aa.setAttribute('aria-expanded', String(this.active === this.menu));
    this.counter.setAttribute('aria-expanded', String(this.active === this.drawer));
    if (this.active) {
      this.cancelExit();
      this.zen.hidden = true;
      this.active.focus({ preventScroll: true });
    } else if (wasActive && !this.unloaded) {
      this.root.focus({ preventScroll: true });
    }
    if (!this.drawer.hidden) {
      const current = this.drawer.querySelector<HTMLElement>('[aria-current]');
      if (current) this.drawer.scrollTop = current.offsetTop - (this.drawer.clientHeight - current.offsetHeight) / 2;
    }
    this.idle();
  }

  private inputs() {
    const reflow = () => this.reflow();
    const resize = () => {
      this.applyViewport();
      reflow();
    };
    this.registerDomEvent(this.win, 'resize', resize);
    const viewport = this.win.visualViewport;
    if (viewport) {
      const pan = () => this.applyViewport();
      viewport.addEventListener('resize', resize);
      viewport.addEventListener('scroll', pan);
      this.register(() => {
        viewport.removeEventListener('resize', resize);
        viewport.removeEventListener('scroll', pan);
      });
    }
    this.applyViewport();
    this.registerDomEvent(this.frame, 'load', reflow, true);
    // Obsidian and Scripture cards may fill embeds after MarkdownRenderer resolves.
    const embeds = new MutationObserver(records => {
      if (this.groups && records.some(r => r.target.parentElement?.closest('.internal-embed') ||
          (r.target.nodeType === 1 && (r.target as Element).matches('.internal-embed')))) reflow();
    });
    embeds.observe(this.frame, {childList:true, subtree:true, characterData:true});
    this.register(() => embeds.disconnect());
    this.doc.fonts?.addEventListener?.('loadingdone', reflow);
    this.register(() => this.doc.fonts?.removeEventListener?.('loadingdone', reflow));
    this.registerDomEvent(this.frame, 'scroll', e => {
      if (e.target === this.content && this.groups) {
        this.updateScroll();
        this.idle();
      }
    }, true);

    const scope = new Scope(this.app.scope);
    scope.register(null, null, e => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.view && e.view !== this.win)) return;
      if (e.isComposing || e.key === 'Process') return;
      const focused = this.doc.activeElement as HTMLElement | null;
      if (this.unsavedDialog) {
        if (e.key === 'Escape' && !e.repeat) { this.dismissUnsavedDialog(); return false; }
        if (e.key === ' ' && focused?.closest('button')) return;
        if (['Home','End',' ','PageUp','PageDown','ArrowLeft','ArrowRight'].includes(e.key)) return false;
        return;
      }
      if (this.editingNote) {
        if (e.key === 'Escape' && !e.repeat) { this.closeNoteEditor(); return false; }
        return;
      }
      if (focused?.matches('textarea')) return;
      // Keep page-turning shortcuts from acting behind an open Aa menu or outline drawer.
      if (this.active) {
        if (e.key === 'Escape' && !e.repeat) { this.panel(); return false; }
        return;
      }
      // A focused note box handles Enter/Space itself (opens the popup) instead
      // of turning the page.
      if ((e.key === 'Enter' || e.key === ' ') && focused?.matches('.sm-note')) return;
      if (this.closeReader && ['Home','End'].includes(e.key)) this.closeReader();
      if (e.key === 'Enter' && this.closeReader && !focused?.closest('a,button')) {
        this.closeReader();
        return false;
      }
      if ((e.key === 'Enter' || e.key === ' ') && focused?.matches('.sm-zoom')) {
        const card = focused.closest<HTMLElement>('.sm-bible');
        if (card) this.readCard(card);
        return false;
      }
      switch (e.key) {
        case 'Escape':
          if (e.repeat) return false;
          this.requestExit();
          break;
        case 'Home': this.go(0); break;
        case 'End': this.go(this.pages.length - 1, Infinity); break;
        case ' ':
          if (this.root.querySelector('button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible')) return;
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
    // Keep Tab inside the open dialog, skipping controls in collapsed details.
    this.registerDomEvent(this.root, 'keydown', e => {
      if (e.key !== 'Tab' || e.defaultPrevented) return;
      const dialog = this.unsavedDialog ?? this.notePopup ?? this.active;
      if (!dialog) return;
      const controls = dialog.querySelectorAll<HTMLElement>(
        'textarea:enabled,button:enabled:not(details:not([open]) button),summary');
      const first = controls[0], last = controls[controls.length - 1];
      const focused = this.doc.activeElement;
      if (focused && dialog.contains(focused) && focused !== dialog && focused !== (e.shiftKey ? first : last)) return;
      e.preventDefault();
      (e.shiftKey ? last : first)?.focus();
    });
    // Keep pointer-activated buttons from acquiring keyboard focus on the next keydown.
    this.registerDomEvent(this.root, 'mousedown', e => {
      e.stopPropagation();
      if (this.elementOf(e.target)?.closest('button.sm-button')) {
        e.preventDefault();
        this.root.focus({ preventScroll: true });
      }
    });
    for (const type of ['pointerdown', 'mouseup'] as const)
      this.registerDomEvent(this.root, type, e => e.stopPropagation());
    this.registerDomEvent(this.root, 'touchmove', e => e.stopPropagation(), { passive: true });

    this.registerDomEvent(this.root, 'click', e => {
      this.idle();
      const node = this.elementOf(e.target);
      if (!this.active || (node && (this.active.contains(node) || this.aa.contains(node) || this.counter.contains(node)))) return;
      e.preventDefault();
      e.stopPropagation();
      this.panel();
    }, true);
    this.registerDomEvent(this.root, 'click', e => {
      if (!this.elementOf(e.target)?.closest('a,.internal-link,.external-link')) e.stopPropagation();
    });

    const controls = 'button,input,textarea,select,video,audio,iframe,canvas,summary';
    const interactive = 'a,img,.image-embed,.callout,.internal-link,.sm-note,[role="button"]';
    let swiped = false;
    let preventTouchEnd = false;
    let touchEnded = false;
    let start: PointerEvent | undefined;
    const edgeDirection = (first: PointerEvent, clientX: number, clientY: number, timeStamp: number) => {
      if (this.active || this.closeReader || this.elementOf(first.target)?.closest(interactive)) return 0;
      if (Math.hypot(clientX - first.clientX, clientY - first.clientY) >= 10 || timeStamp - first.timeStamp >= 350) return 0;
      const rect = this.frame.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      return x <= .2 ? -1 : x >= .8 ? 1 : 0;
    };
    this.registerDomEvent(this.root, 'touchstart', e => {
      preventTouchEnd = false;
      touchEnded = false;
      e.stopPropagation();
    }, { passive: true });
    this.registerDomEvent(this.frame, 'pointerdown', e => {
      this.idle();
      swiped = false;
      preventTouchEnd = false;
      const target = this.elementOf(e.target);
      const surface = target?.closest('img,.image-embed,.callout');
      // A gesture that starts while a note is being edited must not turn the page,
      // even if the tap itself blurs the textarea before the pointer is released.
      start = !this.editingNote && e.isPrimary && e.button === 0 && !target?.closest(controls) &&
        (surface || !target?.closest(interactive)) ? e : undefined;
    }, true);
    const fragmentTarget = (anchor: HTMLAnchorElement): HTMLElement | undefined => {
      if (!this.content) return undefined;
      try {
        const id = decodeURIComponent(anchor.getAttribute('href')!.slice(1));
        if (!id) return undefined;
        // MarkdownRenderer restarts footnote numbering in each manual section.
        const selector = '#' + CSS.escape(id);
        return anchor.closest('.sm-section')?.querySelector<HTMLElement>(selector) ??
          this.content.querySelector<HTMLElement>(selector) ?? undefined;
      } catch { return undefined; }
    };
    // Track swipes before the link lock stops pointerdown on linked images.
    // Resolving fragment links (footnotes) stay allowed while locked: they only navigate within the manuscript.
    for (const event of ['click','auxclick','mousedown','pointerdown'] as const) {
      this.registerDomEvent(this.frame, event, e => {
        if (!this.locked || !this.prefs.links) return;
        const link = this.elementOf(e.target)?.closest('a,.internal-link,.external-link');
        if (!link) return;
        if (link.matches('a[href^="#"]') && fragmentTarget(link as HTMLAnchorElement)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    }
    this.registerDomEvent(this.frame, 'click', e => {
      if (!swiped || !e.detail) return;
      swiped = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    // Footnote refs/backrefs point at blocks that may be hidden on another page (display:none),
    // so the browser's fragment jump silently does nothing. Turn the page first, then scroll.
    this.registerDomEvent(this.frame, 'click', e => {
      if (this.closeReader || !this.content) return;
      const anchor = this.elementOf(e.target)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const target = fragmentTarget(anchor);
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      const page = this.pages.findIndex(item => item.some(block => block.el === target || block.el.contains(target)));
      if (page >= 0 && page !== this.index) this.go(page);
      if (!target.getClientRects().length) return;
      const delta = target.getBoundingClientRect().top - this.content.getBoundingClientRect().top;
      if (delta) this.content.scrollTop += delta - 12;
      this.updateScroll();
    }, true);
    this.registerDomEvent(this.frame, 'click', e => {
      const node = this.elementOf(e.target);
      if (!node || node.closest(controls) || node.closest('a,.internal-link,.external-link')) return;
      const title = node.closest('.sm-zoom');
      if (!this.closeReader && !title) return;
      e.stopPropagation();
      e.preventDefault();
      if (this.closeReader) this.closeReader();
      else {
        const card = title!.closest<HTMLElement>('.sm-bible');
        if (card) this.readCard(card);
      }
    }, true);
    this.registerDomEvent(this.root, 'touchend', e => {
      touchEnded = true;
      e.stopPropagation();
      const touch = e.changedTouches[0];
      if (preventTouchEnd || (start && touch && edgeDirection(start, touch.clientX, touch.clientY, e.timeStamp))) {
        preventTouchEnd = false;
        e.preventDefault();
      }
    }, { passive: false });
    this.registerDomEvent(this.win, 'pointercancel', () => {
      start = undefined;
      preventTouchEnd = false;
    });
    const finishPointer = (e: PointerEvent) => {
      const first = start;
      start = undefined;
      if (!first || this.active || first.pointerId !== e.pointerId) return;
      const dx = e.clientX - first.clientX, dy = e.clientY - first.clientY;
      const hasSelection = !!this.win.getSelection()?.toString();
      const firstEl = this.elementOf(first.target);
      const canSwipe = !hasSelection && (e.pointerType !== 'mouse' ||
        !!firstEl?.closest('img,.image-embed,.callout'));
      if (canSwipe && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        swiped = true;
        this.step(dx < 0 ? 1 : -1);
      } else if (!hasSelection && !this.closeReader && !firstEl?.closest(interactive) && Math.hypot(dx, dy) < 10 && e.timeStamp - first.timeStamp < 350) {
        const edge = edgeDirection(first, e.clientX, e.clientY, e.timeStamp);
        if (edge) {
          swiped = true;
          if (e.pointerType === 'touch' && !touchEnded) preventTouchEnd = true;
          return this.step(edge);
        }
        this.cancelExit();
        this.zen.hidden = !this.zen.hidden;
        this.idle();
      }
    };
    this.registerDomEvent(this.root, 'pointerup', e => {
      e.stopPropagation();
      finishPointer(e);
    });
    this.registerDomEvent(this.win, 'pointerup', finishPointer);
  }
}
