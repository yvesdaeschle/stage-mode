import { App, Notice, TFile } from 'obsidian';
import { messages } from './i18n';
import { normalizeNoteValue, noteDefs, replaceNoteBody, writeNoteBody, type NoteDef } from './inputs';

interface Draft {
  id: string;
  label: string;
  value: string;
  saved: string;
  status: string;
  conflict: boolean;
  timer?: number;
  writing?: Promise<void>;
}

/** A draft survives layout changes and can only write its own manuscript box. */
export class NoteStore {
  private unloaded = false;
  private drafts = new Map<string, Draft>();
  private dirty = new Set<string>();

  constructor(private app: App, private file: TFile, public source: string, private win: Window,
    private notify: (id: string, text: string, unsaved: boolean) => void) {}

  get(id: string): Readonly<Draft> | undefined { return this.drafts.get(id); }

  get pending() {
    for (const draft of this.drafts.values())
      if (draft.writing || draft.timer !== undefined) return true;
    return false;
  }

  unsavedNoteIds() { return Array.from(this.dirty); }

  initialize({ id, initial }: NoteDef, label: string) {
    const draft = this.drafts.get(id);
    if (!draft) {
      this.drafts.set(id, { id, label, value: initial, saved: initial, status: '', conflict: false });
      return;
    }
    draft.label = label;
    if (draft.conflict && initial === normalizeNoteValue(draft.value)) {
      draft.conflict = false;
      draft.saved = initial;
      this.update(draft, '');
    }
  }

  private update(draft: Draft, status: string) {
    draft.status = status;
    if (normalizeNoteValue(draft.value) === draft.saved) this.dirty.delete(draft.id);
    else this.dirty.add(draft.id);
    if (!this.unloaded) this.notify(draft.id, status, this.dirty.size > 0);
  }

  edit(id: string, value: string, immediate = false) {
    const draft = this.drafts.get(id);
    if (!draft || this.unloaded) return;
    draft.value = value;
    this.cancelTimer(draft);
    if (draft.conflict) return this.update(draft, draft.status);
    if (normalizeNoteValue(value) === draft.saved) return this.update(draft, '');
    this.update(draft, '…');
    if (immediate) void this.saveNote(id);
    else draft.timer = this.win.setTimeout(() => { void this.saveNote(id); }, 600);
  }

  private cancelTimer(draft: Draft) {
    if (draft.timer !== undefined) this.win.clearTimeout(draft.timer);
    draft.timer = undefined;
  }

  private saveNote(id: string): Promise<void> {
    const draft = this.drafts.get(id);
    if (!draft || draft.conflict) return Promise.resolve();
    this.cancelTimer(draft);
    draft.writing ??= this.persist(draft).finally(() => { draft.writing = undefined; });
    return draft.writing;
  }

  private async persist(draft: Draft) {
    const { id, saved } = draft;
    const value = normalizeNoteValue(draft.value);
    if (value === saved) return this.update(draft, '');
    let outcome: string = 'missing';
    try {
      await this.app.vault.process(this.file, data => {
        const def = noteDefs(data).find(item => item.id === id);
        if (!def) return data;
        if (def.initial === value) { outcome = 'saved'; return data; }
        if (def.initial !== saved) { outcome = 'conflict'; return data; }
        outcome = 'saved';
        return writeNoteBody(data, def, value);
      });
    } catch (error) {
      console.error(error);
      this.update(draft, messages().saveFailed);
      return;
    }
    const t = messages();
    if (outcome === 'saved') {
      draft.saved = value;
      this.source = replaceNoteBody(this.source, id, value) ?? this.source;
      this.update(draft, t.saved);
      if (this.dirty.has(id)) this.edit(id, draft.value);
      return;
    }
    draft.conflict = true;
    this.update(draft, outcome === 'missing' ? t.notSavedMissing : t.notSavedConflict);
    if (!this.unloaded) new Notice(t.noteConflictNotice(draft.label));
  }

  async flushNotes() {
    for (const draft of this.drafts.values()) {
      this.cancelTimer(draft);
      if (draft.writing) await draft.writing;
      if (this.dirty.has(draft.id) && !draft.conflict) await this.saveNote(draft.id);
    }
  }

  discard() {
    for (const draft of this.drafts.values()) this.cancelTimer(draft);
    this.drafts.clear();
    this.dirty.clear();
  }

  dispose() {
    this.unloaded = true;
    for (const draft of this.drafts.values()) this.cancelTimer(draft);
    void this.flushNotes();
  }
}
