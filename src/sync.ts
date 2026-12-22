import { App, Component, Notice } from 'obsidian';

// Obsidian's runtime-only plugin manager is internal. Never use the
// *AndSave variants or change the vault's list of enabled plugins.
interface Manager {
  enabledPlugins: Set<string>;
  plugins: Record<string, { context?: { isIdle?: () => boolean } } | undefined>;
  disablePlugin(id: string): Promise<void>;
  enablePlugin(id: string): Promise<void>;
}
const id = 'sync-engine';
let transition = Promise.resolve();

export function pauseSync(app: App, owner: Component) {
  let closed = false, paused = false;
  const manager = (app as App & {plugins?: Manager}).plugins;
  if (!manager) return;
  const enabled = () => manager.enabledPlugins?.has(id);
  const loaded = () => manager.plugins?.[id];
  // Serialize close followed immediately by another presentation.
  let retry: number | undefined;
  const attempt = async () => {
    if (closed || !enabled()) return;
    const sync = loaded();
    const idle = sync?.context?.isIdle?.();
    if (idle === false) {
      retry = window.setTimeout(queue, 2000);
      return;
    }
    if (!sync || typeof manager.disablePlugin !== 'function' ||
        typeof manager.enablePlugin !== 'function' || idle !== true) {
      new Notice('Sync Engine konnte nicht sicher pausiert werden und bleibt aktiv.');
      return;
    }
    paused = true;
    await manager.disablePlugin(id);
    if (loaded()) throw Error('Sync Engine still loaded');
  };
  function queue() {
    transition = transition.then(attempt).catch(() => {
      new Notice('Pause der Sync Engine nicht bestätigt. Bitte Status prüfen.');
    });
  }
  queue();
  owner.register(() => {
    closed = true;
    window.clearTimeout(retry);
    transition = transition.then(async () => {
      if (!paused || !enabled() || loaded()) return;
      await manager.enablePlugin(id);
      if (!loaded()) throw Error('Sync Engine not loaded');
    }).catch(() => { new Notice('Sync Engine konnte nicht neu geladen werden. Bitte in Obsidian prüfen.', 0); });
  });
}
