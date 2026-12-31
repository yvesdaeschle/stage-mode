import { MarkdownView, Notice, Plugin, TFile } from 'obsidian';
import { messages } from './i18n';
import { keys, options, StageSettings } from './options';
import { Stage, type Resume } from './stage';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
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
      // Storage and manuscript writes are vault preferences, never note directives.
      config.folder = prefs.folder;
      config.embed = prefs.embed;
      config.quality = prefs.quality;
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
