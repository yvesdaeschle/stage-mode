import { App, Component, Notice, setIcon, TFile } from 'obsidian';
import { setBibleZoom } from './cards';
import { messages } from './i18n';
import { ClockMode, clockLabels, keys, Options, switchLabel } from './options';
import { button, menuSection, setupMenu } from './preferences';
import { keepAwake, timer, TimerState } from './session';
import { Viewport } from './mobile';
import { NoteEditor } from './noteEditor';
import { NoteStore } from './notes';
import { Manuscript } from './layout';
import { bindNavigation, setupOutline } from './navigation';

export interface Resume {
  key?: string;
  index: number;
  scroll: number;
  timer: TimerState;
  prefs?: Options;
  baseline?: Options;
}

export class Stage extends Component {
  readonly win = this.doc.defaultView ?? window;
  private prior = this.doc.activeElement as HTMLElement | null;
  unloaded = false;
  exiting = false;
  root!: HTMLElement;
  header!: HTMLElement;
  aa!: HTMLButtonElement;
  clock!: HTMLButtonElement;
  counter!: HTMLButtonElement;
  private draftStatus!: HTMLElement;
  locked = false;
  private lockButton!: HTMLButtonElement;
  watch!: ReturnType<typeof timer>;
  frame!: HTMLElement;
  prev!: HTMLButtonElement;
  next!: HTMLButtonElement;
  zen!: HTMLElement;
  preview!: HTMLElement;
  progress!: HTMLElement;
  menu!: HTMLElement;
  drawer!: HTMLElement;
  outline!: ReturnType<typeof setupOutline>;
  active?: HTMLElement;
  private hideId = 0;
  private confirmId = 0;
  requestExit!: () => void;
  cancelExit!: () => void;
  exitButton?: HTMLButtonElement;

  readonly viewport = new Viewport(this);
  readonly editor = new NoteEditor(this);
  readonly notes: NoteStore;
  readonly manuscript: Manuscript;

  constructor(readonly app: App, readonly file: TFile, source: string,
    readonly doc: Document, resume: Resume | undefined, readonly prefs: Options,
    readonly close: (state?: Resume) => void) {
    super();
    this.notes = new NoteStore(app, file, source, this.win, (id, status, unsaved) => {
      this.editor.setNoteStatus(id, status);
      this.counter.classList.toggle('has-drafts', unsaved);
      const text = unsaved ? messages().unsavedTitle : '';
      if (this.draftStatus.textContent !== text) this.draftStatus.textContent = text;
    });
    this.manuscript = new Manuscript(this, resume);
  }

  override onload() {
    const t = messages();
    this.root = this.doc.body.createDiv('stage-mode-overlay');
    this.register(() => {
      this.unloaded = true;
      this.win.clearTimeout(this.hideId);
      this.win.clearTimeout(this.confirmId);
      this.editor.dispose();
      this.notes.dispose();
      this.manuscript.dispose();
      this.root.remove();
      this.prior?.focus?.({ preventScroll: true });
    });
    this.header = this.root.createEl('header');
    this.aa = button(this.header, 'Aa', () => this.locked && this.prefs.appearance ? this.lock(false) : this.panel(this.menu));
    this.clock = button(this.header, '', () => {});
    this.counter = button(this.header, '…', () => this.panel(this.drawer));
    this.draftStatus = this.root.createSpan({ cls: 'sm-sr-only', attr: { role: 'status', id: 'sm-draft-status' } });
    this.counter.setAttribute('aria-describedby', this.draftStatus.id);
    this.frame = this.root.createDiv('sm-frame');
    this.prev = button(this.frame, '‹', () => this.manuscript.step(-1));
    this.next = button(this.frame, '›', () => this.manuscript.step(1));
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
    this.outline = setupOutline(this);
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
      if (this.notes.unsavedNoteIds().length)
        void this.notes.flushNotes().finally(() => this.close());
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
    this.watch = timer(this, this.clock, duration, this.manuscript.resume?.timer,
      () => this.locked && this.prefs.reset, () => this.prefs.sectionTime && this.prefs.clock === 'timer',
      this.prefs.warning, this.prefs.clock);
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
      if (this.editor.unsavedDialog) return this.editor.dismissUnsavedDialog();
      if (this.editor.editingNote) return this.editor.closeNoteEditor();
      if (this.manuscript.closeReader) return this.manuscript.closeReader();
      if (this.active) return this.panel();
      if (this.locked && this.prefs.exit) {
        new Notice(this.prefs.appearance ? t.unlockTopLeft : t.unlockInMenu);
        return;
      }
      if (this.confirmId && !this.zen.hidden) {
        if (this.exiting) return;
        this.exiting = true;
        this.cancelExit();
        const state = { ...this.manuscript.snapshot(this.watch.read()), prefs: this.prefs };
        return void this.notes.flushNotes().then(() => {
          this.exiting = false;
          if (this.unloaded) return;
          const unsaved = this.notes.unsavedNoteIds();
          if (unsaved.length) this.editor.showUnsavedDialog(unsaved, state);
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
    const toggleLock = () => { this.panel(); this.lock(!this.locked); };
    const settings = setupMenu(this.root, this.menu, fm?.breaks, toggleLock, (mode, rerender, relayout) => {
      this.manuscript.mode = mode;
      if (rerender) void this.manuscript.render();
      // Repeated A+/A− taps would each measure the whole manuscript; paginate once they settle.
      else if (relayout) this.manuscript.reflow(150);
    });
    this.manuscript.mode = settings.mode;
    this.lockButton = settings.lockButton;
    this.tools();
    this.lock(this.prefs.lock);
    this.viewport.mount();
    this.manuscript.observe();
    bindNavigation(this);
    void this.manuscript.render();
  }

  private tools() {
    const t = messages();
    const scripture = menuSection(this.menu, t.groupScripture);
    const time = menuSection(this.menu, t.timeProgress);
    const more = menuSection(this.menu, t.moreOptions);
    const labels = clockLabels();
    for (const key of keys) {
      if (key === 'lock' || key === 'awake') continue;
      const details = ['autoBible', 'bibleZoom', 'biblePreview', 'cues'].includes(key) ? scripture :
        ['clock', 'progress', 'sectionTime'].includes(key) ? time : more;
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
        if (key === 'sectionTime') { this.watch.refresh(); return; }
        if (key === 'progress') { this.progress.hidden = !this.prefs.progress; return; }
        if (key === 'bibleZoom') {
          if (this.manuscript.content) setBibleZoom(this.manuscript.content, this.prefs.bibleZoom);
          return;
        }
        if (['autoBible','cues','notes'].includes(key)) void this.manuscript.render();
        else this.manuscript.layout();
      });
      item.dataset.on = t.on;
      item.dataset.off = t.off;
      item.setAttribute('aria-pressed', String(this.prefs[key]));
    }
  }

  applyClock() {
    this.watch.setMode(this.prefs.clock);
    this.clock.hidden = this.prefs.clock === 'off';
    // No title attribute: its hover hint is the same tooltip class of problem as
    // aria-labels, and the pill's accessible name already carries the reset hint.
    this.clock.removeAttribute('title');
  }

  lock(on: boolean) {
    const t = messages();
    this.locked = on;
    this.cancelExit();
    this.lockButton.empty();
    const icon = this.lockButton.createSpan({ attr: { 'aria-hidden': 'true' } });
    setIcon(icon, on ? 'lock-open' : 'lock');
    this.lockButton.createSpan({ text: on ? t.unlock : t.lock });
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

  syncExitButton() {
    if (!this.exitButton) return;
    const t = messages();
    const locked = this.locked && this.prefs.exit;
    this.exitButton.textContent = locked ? t.exitLocked : t.exitPrompt;
    this.exitButton.classList.toggle('is-locked', locked);
  }

  idle() {
    this.win.clearTimeout(this.hideId);
    if (!this.active && !this.zen.hidden)
      this.hideId = this.win.setTimeout(() => this.zen.hidden = true, 4000);
  }

  syncInert() {
    const blocked = !!(this.active || this.editor.editingNote || this.editor.unsavedDialog);
    for (const el of [this.header, this.frame, this.zen]) el.inert = blocked;
  }

  panel(target?: HTMLElement) {
    if (this.exiting && target) return;
    this.manuscript.closeReader?.();
    if (this.editor.editingNote) this.editor.closeNoteEditor();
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
    if (!this.drawer.hidden) this.outline.reset();
    this.idle();
  }
}
