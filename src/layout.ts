import { Component, MarkdownRenderer, Notice, setIcon } from 'obsidian';
import type { Stage, Resume } from './stage';
import { timedSection, type TimedSection, type TimerState } from './session';
import { scriptureLoader } from './scripture';
import { cards } from './cards';
import { messages } from './i18n';
import { Block, blocks, measure, Mode, paginate, sections } from './pages';
import { noteDefs, type NoteDef } from './inputs';
import { button } from './preferences';

export class Manuscript {
  private resizeId = 0;
  private pageSections: { first?: TimedSection; headings: { el: HTMLElement; time?: TimedSection }[] }[] = [];
  rendering?: Component;
  groups?: HTMLElement[][];
  pages: Block[][] = [];
  index = 0;
  mode: Mode = 'hybrid';
  content?: HTMLElement;

  constructor(private stage: Stage, public resume?: Resume) {}

  dispose() {
    this.stage.win.clearTimeout(this.resizeId);
    this.rendering = undefined;
    this.closeReader = undefined;
  }

  observe() {
    const reflow = () => this.reflow();
    const resize = () => {
      this.stage.viewport.applyViewport();
      reflow();
    };
    this.stage.registerDomEvent(this.stage.win, 'resize', resize);
    const viewport = this.stage.win.visualViewport;
    if (viewport) {
      const pan = () => this.stage.viewport.applyViewport();
      viewport.addEventListener('resize', resize);
      viewport.addEventListener('scroll', pan);
      this.stage.register(() => {
        viewport.removeEventListener('resize', resize);
        viewport.removeEventListener('scroll', pan);
      });
    }
    this.stage.viewport.applyViewport();
    this.stage.registerDomEvent(this.stage.frame, 'load', reflow, true);
    // Obsidian and Scripture cards may fill embeds after MarkdownRenderer resolves.
    const embeds = new MutationObserver(records => {
      if (this.groups && records.some(r => r.target.parentElement?.closest('.internal-embed') ||
          (r.target.nodeType === 1 && (r.target as Element).matches('.internal-embed')))) reflow();
    });
    embeds.observe(this.stage.frame, {childList:true, subtree:true, characterData:true});
    this.stage.register(() => embeds.disconnect());
    this.stage.doc.fonts?.addEventListener?.('loadingdone', reflow);
    this.stage.register(() => this.stage.doc.fonts?.removeEventListener?.('loadingdone', reflow));
    this.stage.registerDomEvent(this.stage.frame, 'scroll', e => {
      if (e.target === this.content && this.groups) {
        this.updateScroll();
        this.stage.idle();
      }
    }, true);
  }

  reflow(delay = 200) {
    this.stage.win.clearTimeout(this.resizeId);
    this.resizeId = this.stage.win.setTimeout(() => this.layout(), delay);
  }

  snapshot(timer: TimerState): Resume {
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

  async render() {
    this.closeReader?.();
    // Capture before the old DOM is detached, including across rapid view changes.
    if (this.groups) this.resume = this.snapshot(this.stage.watch.read());
    // An open note popup intentionally survives a re-render: it is a child of root,
    // outside the rendering content replaced below. applyNotes re-points it at the
    // recreated note box, and layout stays deferred while editing.
    if (this.rendering) this.stage.removeChild(this.rendering);
    this.stage.editor.clearViews();
    const owner = this.rendering = this.stage.addChild(new Component());
    this.stage.prev.disabled = this.stage.next.disabled = true;
    this.groups = undefined;
    this.stage.outline.update();
    const el = this.content = this.stage.frame.createDiv('markdown-rendered markdown-preview-view stage-mode-content sm-measuring');
    owner.register(() => el.remove());
    try {
      // Static callouts should show the last edit even if the user disabled
      // editing while the vault was still writing it.
      if (!this.stage.prefs.notes && this.stage.notes.pending) {
        await this.stage.notes.flushNotes();
        if (this.rendering !== owner) return;
      }
      const loadScripture = scriptureLoader(this.stage.app, this.stage.file.path, owner);
      const defs = new Map<string, NoteDef>();
      if (this.stage.prefs.notes) {
        for (const def of noteDefs(this.stage.notes.source)) if (!defs.has(def.id)) defs.set(def.id, def);
      }
      const seenNotes = new Set<string>();
      for (const chunk of sections(this.stage.notes.source, this.mode)) {
        const group = el.createDiv('sm-section');
        await MarkdownRenderer.render(this.stage.app, chunk, group, this.stage.file.path, owner);
        if (this.rendering !== owner) return;
        cards(group, this.stage.prefs);
        await loadScripture(group);
        if (this.rendering !== owner) return;
        await this.stage.editor.applyNotes(group, owner, defs, seenNotes);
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
      const ready = Promise.allSettled([...images, this.stage.doc.fonts.ready]);
      let timeout = 0;
      const fallback = new Promise<void>(resolve => {
        timeout = this.stage.win.setTimeout(resolve, 1500);
      });
      owner.register(() => this.stage.win.clearTimeout(timeout));
      await Promise.race([ready, fallback]);
      this.stage.win.clearTimeout(timeout);
      if (owner !== this.rendering) return;
      this.groups = Array.from(el.children, blocks);
      this.layout();
    } catch (error) {
      if (owner !== this.rendering) return;
      console.error(error);
      new Notice(messages().renderFailed);
      this.stage.close();
    }
  }

  closeReader?: () => void;
  pendingLayout = false;

  readCard(card: HTMLElement) {
    const content = this.content;
    if (!content || this.closeReader || !content.contains(card)) return;
    this.stage.cancelExit();
    this.stage.zen.hidden = true;
    const scroll = content.scrollTop;
    const marker = this.stage.doc.createComment('Bible passage');
    card.replaceWith(marker);
    content.hidden = true;
    const reader = this.stage.frame.createDiv('stage-mode-content markdown-rendered markdown-preview-view sm-reader');
    reader.append(card);
    this.stage.root.classList.add('sm-reading-mode');
    this.stage.clock.hidden = false;
    const startedWithClockOff = this.stage.prefs.clock === 'off';
    const wasRunning = this.stage.watch.read().running;
    if (startedWithClockOff) {
      this.stage.watch.setMode('timer');
      this.stage.clock.removeAttribute('title');
    }
    reader.tabIndex = -1;
    reader.focus({preventScroll:true});
    this.closeReader = () => {
      this.closeReader = undefined;
      marker.replaceWith(card);
      reader.remove();
      this.stage.root.classList.remove('sm-reading-mode');
      if (startedWithClockOff && this.stage.prefs.clock === 'off' && !wasRunning && this.stage.watch.read().running) {
        this.stage.watch.stop();
      }
      this.stage.applyClock();
      content.hidden = false;
      content.scrollTop = scroll;
      this.stage.root.focus({preventScroll:true});
      if (this.pendingLayout) {
        this.pendingLayout = false;
        this.layout();
      }
    };
  }

  layout() {
    this.stage.viewport.applyViewport();
    // The soft keyboard must not renumber the page the speaker is typing.
    if (this.closeReader || this.stage.editor.editingNote || (this.groups && this.stage.outline.editing)) {
      this.pendingLayout = true;
      return;
    }
    if (!this.content || !this.groups) return;
    this.pendingLayout = false;
    const saved = this.resume ?? this.snapshot(this.stage.watch.read());
    const old = this.pages[this.index]?.find(block => block.key === saved.key);
    this.resume = undefined;
    const key = saved.key;
    const hadPages = this.pages.length > 0;
    const ratio = this.index / Math.max(1, this.pages.length - 1);
    const el = this.content;
    el.classList.add('sm-measuring');
    el.scrollTop = 0;
    for (const group of this.groups) for (const node of group) node.classList.remove('sm-off');
    this.stage.root.classList.toggle('sm-highlight', this.stage.prefs.highlight);
    this.stage.progress.hidden = !this.stage.prefs.progress;
    this.stage.applyClock();
    this.stage.preview.hidden = !this.stage.prefs.preview && !(this.stage.prefs.biblePreview && el.querySelector('.sm-reading'));
    this.stage.root.classList.toggle('sm-has-preview', !this.stage.preview.hidden);
    this.pages = paginate(measure(this.groups, this.stage.prefs.smart), this.mode, el.clientHeight);
    const all = this.pages.flat();
    const anchor = (old && all.find(b => b.el === old.el)) ?? all.find(b => b.key === key);
    for (const group of this.groups) for (const node of group) node.classList.add('sm-off');
    const t = messages();
    const { entries } = this.stage.outline;
    entries.empty();
    let parent = '';
    let time: TimedSection | undefined;
    this.pageSections = [];
    this.pages.forEach((page, i) => {
      const title = page.find(b => b.heading)?.el.textContent;
      const prefix = parent && !page.some(b => b.heading === 1 || b.heading === 2) ? parent + ' · ' : '';
      const headings = [];
      let first = time;
      for (const b of page) {
        if (b.heading !== 1 && b.heading !== 2) continue;
        parent = b.heading === 2 ? b.el.textContent?.trim() ?? '' : '';
        time = timedSection(b.key, parent);
        if (b === page[0] || (page[0].heading === 1 && b === page[1])) first = time;
        else headings.push({ el: b.el, time });
      }
      this.pageSections.push({ first, headings });
      const excerpt = title || page.map(b => this.excerpt(b)).join(' ').trim().replace(/\s+/g, ' ').slice(0, 35);
      const entry = button(entries, '', () => { this.go(i); this.stage.panel(); });
      entry.createSpan({ text: String(i + 1) });
      entry.createSpan({ text: prefix + (excerpt || '—') });
    });
    this.stage.exitButton = button(entries, t.exitPrompt, () => {
      this.stage.panel();
      this.stage.requestExit();
    });
    this.stage.exitButton.addClass('sm-exit');
    this.stage.syncExitButton();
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

  go(i: number, scroll = 0) {
    if (this.stage.editor.editingNote || !this.groups || !this.pages[i] || !this.content) return;
    for (const b of this.pages[this.index] ?? []) b.el.classList.add('sm-off');
    this.index = i;
    for (const b of this.pages[i]) b.el.classList.remove('sm-off');
    this.content.scrollTop = scroll === Infinity ? this.content.scrollHeight : scroll;
    const next = this.pages[i + 1];
    const reading = this.stage.prefs.biblePreview && next?.map(({el}) =>
      el.matches('.sm-reading') ? el : el.querySelector('.sm-reading')).find(Boolean);
    const label = reading ? this.calloutTitle(reading) : '';
    const t = messages();
    this.stage.preview.empty();
    if (label) {
      this.stage.preview.createSpan({ text: t.upNext + ' · ' });
      const icon = this.stage.preview.createSpan({ cls: 'sm-preview-icon', attr: { 'aria-hidden': 'true' } });
      setIcon(icon, 'book-open');
      this.stage.preview.createSpan({ text: ' ' + (/^(?:lies|read)\s/i.test(label) ? label : t.readWord + label) });
    } else if (this.stage.prefs.preview && next?.[0]) {
      this.stage.preview.textContent = this.excerpt(next[0]).split('\n')[0];
    }
    this.stage.outline.update();
    this.stage.counter.textContent = (i + 1) + ' / ' + this.pages.length;
    this.stage.progress.setCssProps({ '--sm-complete': (100 * (i + 1) / this.pages.length) + '%' });
    this.updateScroll();
    this.stage.drawer.querySelector('[aria-current]')?.removeAttribute('aria-current');
    this.stage.outline.entries.children[i]?.setAttribute('aria-current', 'page');
    this.stage.idle();
  }

  updateScroll() {
    const el = this.content;
    if (!el) return;
    // In scrollable modes several H2s can occupy one page. Change sections
    // when the next heading reaches the reading position near the top.
    const section = this.pageSections[this.index];
    if (section && !this.closeReader && this.groups) {
      let active = section.first;
      if (section.headings.length) {
        const top = el.getBoundingClientRect().top + el.clientHeight * 0.25;
        for (const heading of section.headings) {
          if (heading.el.getBoundingClientRect().top > top) break;
          active = heading.time;
        }
      }
      this.stage.watch.setSection(active);
    }
    const more = el.scrollHeight - el.clientHeight - el.scrollTop > 0.5;
    this.stage.frame.classList.toggle('sm-more', more);
    this.stage.prev.disabled = this.stage.editor.editingNote || (!this.index && el.scrollTop <= 0.5);
    this.stage.next.disabled = this.stage.editor.editingNote || (this.index === this.pages.length - 1 && !more);
  }

  step(direction: number) {
    if (this.stage.editor.editingNote) return;
    this.closeReader?.();
    const el = this.content;
    if (!el || !this.groups) return;
    const remaining = direction > 0 ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop;
    if (remaining > 0.5) {
      el.scrollTop += direction * Math.max(1, Math.round(el.clientHeight * .85));
      this.updateScroll();
    } else this.go(this.index + direction, direction < 0 ? Infinity : 0);
  }
}
