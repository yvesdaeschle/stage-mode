import { Component, MarkdownRenderer, Notice, setIcon } from 'obsidian';
import type { Stage, Resume } from './stage';
import { messages } from './i18n';
import { normalizeNoteValue, type NoteDef } from './inputs';
import { elementOf } from './navigation';
import { button } from './preferences';

export class NoteEditor {
  unsavedDialog?: HTMLElement;
  private noteViews = new Map<string, { owner: Component; value: string }>();
  editingNote = false;
  notePopup?: HTMLElement;
  notePopupInput?: HTMLTextAreaElement;
  notePopupStatus?: HTMLElement;
  notePopupId?: string;
  notePopupBox?: HTMLElement;
  notePopupPosition?: { left: number; top: number };
  notePopupReturnFocus = false;

  constructor(private stage: Stage) {}

  dispose() {
    if (this.notePopupId && this.notePopupInput) this.stage.notes.edit(this.notePopupId, this.notePopupInput.value);
    this.dismissUnsavedDialog();
    this.editingNote = false;
    this.notePopup = this.notePopupInput = this.notePopupStatus = this.notePopupBox = undefined;
    this.notePopupId = undefined;
    this.noteViews.clear();
  }

  clearViews() {
    for (const view of this.noteViews.values()) this.stage.removeChild(view.owner);
    this.noteViews.clear();
  }

  resize() {
    if (this.notePopupInput) this.growNote(this.notePopupInput);
    this.reclampNotePopup();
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
    const bounds = this.stage.viewport.notePopupBounds(0, 0);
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
      const popupStyle = this.stage.win.getComputedStyle(popup);
      const areaStyle = this.stage.win.getComputedStyle(area);
      const sameRow = !!(headRect && actionsRect &&
        headRect.top < actionsRect.bottom && actionsRect.top < headRect.bottom);
      const chrome = sameRow
        ? Math.max(head, actions) + (parseFloat(popupStyle.rowGap) || 0)
        : head + actions + (actionsEl ? (parseFloat(this.stage.win.getComputedStyle(actionsEl).marginTop) || 0) : 0);
      overhead = chrome
        + (parseFloat(popupStyle.paddingTop) || 0) + (parseFloat(popupStyle.paddingBottom) || 0)
        + (parseFloat(popupStyle.borderTopWidth) || 0) + (parseFloat(popupStyle.borderBottomWidth) || 0)
        + (parseFloat(areaStyle.marginTop) || 0) + (parseFloat(areaStyle.marginBottom) || 0);
    }
    const max = Math.max(36, Math.floor(ceiling - overhead));
    area.setCssProps({ height: '' });
    area.setCssProps({ height: Math.min(area.scrollHeight + 2, max) + 'px' });
  }

  private placeNotePopup(popup: HTMLElement) {
    const rect = popup.getBoundingClientRect();
    const bounds = this.stage.viewport.notePopupBounds(rect.width, rect.height);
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
    if (this.editingNote || this.stage.exiting || !this.stage.prefs.notes) return;
    const label = this.stage.notes.get(id)?.label ?? id;
    const layer = this.stage.root.createDiv('sm-note-layer');
    const backdrop = layer.createDiv('sm-note-backdrop');
    const popup = layer.createDiv('sm-note-popup');
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    const head = popup.createDiv('sm-note-head');
    const icon = this.stage.doc.createElement('span');
    icon.className = 'sm-note-icon';
    icon.setAttribute('aria-hidden', 'true');
    setIcon(icon, 'pencil');
    const title = this.stage.doc.createElement('span');
    title.className = 'sm-note-title';
    title.id = 'sm-note-popup-title';
    title.textContent = label;
    popup.setAttribute('aria-labelledby', title.id);
    const status = this.stage.doc.createElement('span');
    status.className = 'sm-note-status';
    status.textContent = box.querySelector('.sm-note-status')?.textContent ?? '';
    head.append(icon, title, status);
    const input = this.stage.doc.createElement('textarea');
    input.className = 'sm-note-input';
    input.rows = 3;
    input.value = this.stage.notes.get(id)?.value ?? '';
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
    this.stage.syncInert();
    this.stage.prev.disabled = this.stage.next.disabled = true;
    box.classList.add('sm-note-open');

    input.addEventListener('input', () => {
      this.stage.notes.edit(id, input.value);
      this.growNote(input);
      this.reclampNotePopup();
      this.stage.manuscript.pendingLayout = true;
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
        const bounds = this.stage.viewport.notePopupBounds(current.width, current.height);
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
    this.stage.win.requestAnimationFrame(() => {
      if (this.notePopupId === id) this.placeNotePopup(popup);
    });
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }

  closeNoteEditor() {
    const layer = this.notePopup;
    if (!layer) return;
    const id = this.notePopupId!;
    const box = this.notePopupBox;
    const input = this.notePopupInput;
    const returnFocus = this.notePopupReturnFocus;
    const value = input?.value ?? this.stage.notes.get(id)?.value ?? '';
    layer.remove();
    this.notePopup = this.notePopupStatus = this.notePopupBox = undefined;
    this.notePopupInput = undefined;
    this.notePopupId = undefined;
    this.notePopupReturnFocus = false;
    this.editingNote = false;
    this.stage.syncInert();
    box?.classList.remove('sm-note-open');
    this.stage.manuscript.updateScroll();
    this.stage.viewport.applyViewport();
    this.stage.notes.edit(id, value, true);
    if (box) void this.previewNote(id, box, value);
    if (returnFocus && box?.isConnected) box.focus({ preventScroll: true });
  }

  private async previewNote(id: string, box: HTMLElement, value: string) {
    const normalized = normalizeNoteValue(value);
    const previous = this.noteViews.get(id);
    // Compare the latest requested preview, including renders still in flight.
    // Reverting an edit must supersede a slow render of the intermediate text.
    if (!box.isConnected || previous?.value === normalized) {
      if (this.stage.manuscript.pendingLayout && !this.editingNote) this.stage.manuscript.layout();
      return;
    }
    const view = this.stage.doc.createElement('div');
    view.className = 'sm-note-view markdown-rendered';
    view.setAttribute('aria-hidden', 'true');
    const owner = this.stage.addChild(new Component());
    this.noteViews.set(id, { owner, value: normalized });
    if (previous) this.stage.removeChild(previous.owner);
    try {
      await MarkdownRenderer.render(this.stage.app, normalized, view, this.stage.file.path, owner);
    } catch (error) {
      console.error(error);
      view.textContent = normalized;
    }
    if (!box.isConnected || this.noteViews.get(id)?.owner !== owner) return;
    const old = box.querySelector('.sm-note-view');
    if (old) old.replaceWith(view);
    else box.append(view);
    if (this.stage.manuscript.groups) this.stage.manuscript.layout();
  }

  setNoteStatus(id: string, text: string) {
    for (const box of this.stage.manuscript.content?.querySelectorAll<HTMLElement>('[data-sm-note]') ?? [])
      if (box.dataset.smNote === id) {
        const status = box.querySelector('.sm-note-status');
        if (status) status.textContent = text;
      }
    if (this.notePopupId === id && this.notePopupStatus) this.notePopupStatus.textContent = text;
  }

  async applyNotes(group: HTMLElement, owner: Component,
      defs: Map<string, NoteDef>, seen: Set<string>) {
    if (!this.stage.prefs.notes) return;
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
      this.stage.notes.initialize(def, label);
      const box = this.stage.doc.createElement('div');
      box.className = 'sm-note';
      box.dataset.smNote = id;
      box.tabIndex = 0;
      box.setAttribute('role', 'button');
      const head = this.stage.doc.createElement('div');
      head.className = 'sm-note-head';
      const icon = this.stage.doc.createElement('span');
      icon.className = 'sm-note-icon';
      icon.setAttribute('aria-hidden', 'true');
      setIcon(icon, 'pencil');
      const title = this.stage.doc.createElement('span');
      title.className = 'sm-note-title';
      title.id = 'sm-note-title-' + id;
      title.textContent = label;
      box.setAttribute('aria-labelledby', title.id);
      const status = this.stage.doc.createElement('span');
      status.className = 'sm-note-status';
      status.textContent = this.stage.notes.get(id)?.status ?? '';
      head.append(icon, title, status);
      box.append(head);
      owner.registerDomEvent(box, 'click', e => {
        if (elementOf(e.target)?.closest('a')) return;
        if (this.stage.win.getSelection()?.toString()) return; // let the user select and copy rendered text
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
      await this.previewNote(id, box, this.stage.notes.get(id)?.value ?? '');
      if (this.stage.manuscript.rendering !== owner) return;
    }
  }

  dismissUnsavedDialog() {
    if (!this.unsavedDialog) return;
    this.unsavedDialog.remove();
    this.unsavedDialog = undefined;
    this.stage.syncInert();
    if (!this.stage.unloaded) this.stage.root.focus({ preventScroll: true });
  }

  showUnsavedDialog(ids: string[], state: Resume) {
    this.dismissUnsavedDialog();
    const layer = this.stage.root.createDiv('sm-note-layer sm-unsaved-layer');
    layer.createDiv('sm-note-backdrop').addEventListener('click', () => this.dismissUnsavedDialog());
    const dialog = layer.createDiv('sm-unsaved-dialog');
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    const t = messages();
    const title = dialog.createDiv({ cls: 'sm-unsaved-title', text: t.unsavedTitle });
    title.id = 'sm-unsaved-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const names = ids.map(id => `"${this.stage.notes.get(id)?.label ?? id}"`).join(', ');
    const hasConflict = ids.some(id => this.stage.notes.get(id)?.conflict);
    const plural = ids.length > 1;
    dialog.createEl('p', {
      cls: 'sm-unsaved-text',
      text: hasConflict ? t.unsavedConflictText(names, plural) : t.unsavedFailedText(names, plural)
    });
    const actions = dialog.createDiv('sm-unsaved-actions');
    const copy = button(actions, t.copyText, () => {
      const text = ids.map(id => {
        const label = this.stage.notes.get(id)?.label ?? id;
        return `${label}:\n${this.stage.notes.get(id)?.value ?? ''}`;
      }).join('\n\n---\n\n');
      const clip = this.stage.win.navigator?.clipboard;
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
      this.stage.notes.discard();
      this.dismissUnsavedDialog();
      this.stage.close(state);
    });
    discard.classList.add('is-danger');
    copy.classList.add('is-secondary');
    back.classList.add('sm-note-done');
    this.unsavedDialog = layer;
    this.stage.syncInert();
    back.focus({ preventScroll: true });
  }
}
