import { App, Plugin, PluginSettingTab, Setting } from 'obsidian';

export const clockModes = ['off', 'timer', 'time'] as const;
export type ClockMode = typeof clockModes[number];
export const clockLabels: Record<ClockMode, string> = { off: 'Aus', timer: 'Stoppuhr', time: 'Uhrzeit' };
export const switches = {
  bibleZoom: ['Bibelstellen durch Tippen vergrößern', 'Auf den Titel tippen, um die Leseansicht zu öffnen.'],
  biblePreview: ['Nächste Lesestelle ankündigen', 'Die erste Lesestelle der nächsten Seite am unteren Rand anzeigen.'],
  autoBible: ['Bibelstellen automatisch erkennen', 'Deutsche Buchnamen mit Kapitel und Vers markieren, „Lies …“ besonders betonen.'],
  cues: ['Regiehinweise', 'Einträge wie [Pause], [Bild 1] und [Warten] hervorheben.'],
  notes: ['Notizboxen', 'Eingaben in [!notiz-id]-Kästen erlauben und in der Notiz speichern.'],
  smart: ['Zusammenhängende Karten', 'Kurze Listen und Regiehinweise beim Blättern zusammenhalten. Notizboxen bleiben, wo Platz ist.'],
  preview: ['Nächste Zeile', 'Am unteren Rand den Anfang der nächsten Seite zeigen.'],
  pauseSync: ['Sync Engine pausieren', 'Nur bei Leerlauf für die Dauer des Vortrags entladen und anschließend neu laden. Laufende Abgleiche bleiben aktiv.'],
  progress: ['Fortschrittsbalken', 'Zeigt den Seitenfortschritt am unteren Rand.'],
  clock: ['Uhr', 'Stoppuhr, Uhrzeit oder ausblenden.'],
  highlight: ['Kernaussagen', 'Fettdruck wie mit Textmarker hervorheben.'],
  awake: ['Bildschirm wach halten', 'Wenn das Gerät es unterstützt, den Ruhemodus während des Vortrags verhindern.'],
  appearance: ['Sperre schützt Darstellung', 'Das Aa-Menü bis zum Entsperren ausblenden.'],
  links: ['Sperre schützt Links', 'Links während der Sperre deaktivieren.'],
  reset: ['Sperre schützt die Uhr', 'Langes Drücken setzt die Uhr während der Sperre nicht zurück.'],
  exit: ['Sperre schützt vor Beenden', 'Vor dem Beenden entsperren.'],
  lock: ['Gesperrt starten', 'Links, Einstellungen, Zurücksetzen und Beenden bis zum Entsperren schützen.']
};
export type Options = Record<Exclude<keyof typeof switches, 'clock'>, boolean> & { clock: ClockMode; warning: number };
export const defaults: Options = { bibleZoom:true, biblePreview:true, cues:true, notes:true, smart:true,
  pauseSync:false, warning:120, awake:true, appearance:true, autoBible:false, progress:true, clock:'timer', highlight:true, links:true, reset:true, exit:true, preview:false, lock:false };

export const keys = Object.keys(switches) as (keyof typeof switches)[];
export function options(saved: (Partial<Record<keyof typeof switches, unknown>> & { warning?: unknown }) | null | undefined, base: Options = defaults) {
  const result = { ...base };
  for (const k of keys) {
    if (k === 'clock') continue;
    const value = saved?.[k];
    if (typeof value === 'boolean') result[k] = value;
  }
  const clock = saved?.clock;
  if (typeof clock === 'boolean') result.clock = clock ? 'timer' : 'off';
  else if (typeof clock === 'string' && (clockModes as readonly string[]).includes(clock)) result.clock = clock as ClockMode;
  const warning = saved?.warning;
  if (typeof warning === 'number' && Number.isFinite(warning) && warning >= 0) result.warning = warning;
  return result;
}

export class StageSettings extends PluginSettingTab {
  constructor(app: App, plugin: Plugin, private prefs: Options, private save: () => Promise<void>) {
    super(app, plugin);
  }
  display() {
    this.containerEl.empty();
    this.containerEl.createEl('p', {text:'Gilt ab dem nächsten Öffnen. Im Aa-Menü kannst du die aktuelle Sitzung anpassen.'});
    const heading = (name: string) => this.containerEl.createEl('h3', { text: name });
    heading('Darstellung');
    const toggles = (...names: Exclude<keyof typeof switches, 'clock'>[]) => {
      for (const k of names) {
        const [name, desc] = switches[k];
        new Setting(this.containerEl).setName(name).setDesc(desc).addToggle(t =>
          t.setValue(this.prefs[k]).onChange(async value => { this.prefs[k] = value; await this.save(); }));
      }
    };
    toggles('smart', 'preview', 'progress', 'highlight', 'awake');
    heading('Zeit und Gliederung');
    new Setting(this.containerEl).setName(switches.clock[0]).setDesc(switches.clock[1]).addDropdown(d =>
      d.addOptions({ ...clockLabels }).setValue(this.prefs.clock).onChange(async value => {
        if (!(clockModes as readonly string[]).includes(value)) return;
        this.prefs.clock = value as ClockMode;
        await this.save();
      }));
    new Setting(this.containerEl).setName('Warnung vor Ablauf').setDesc('Restzeit in Sekunden. 0 deaktiviert die Vorwarnung.').addText(t => {
      t.setValue(String(this.prefs.warning));
      t.inputEl.type = 'number';
      t.inputEl.min = '0';
      t.onChange(async value => {
        const trimmed = value.trim();
        const valid = /^\d+$/.test(trimmed) && Number.isSafeInteger(Number(trimmed));
        t.inputEl.setAttribute('aria-invalid', String(!valid));
        t.inputEl.style.borderColor = valid ? '' : 'var(--text-error, #c0392b)';
        if (!valid) return;
        this.prefs.warning = Number(trimmed);
        await this.save();
      });
    });
    heading('Bibel und Regie');
    toggles('autoBible', 'bibleZoom', 'biblePreview', 'cues');
    heading('Notizen');
    toggles('notes');
    heading('Sperre');
    toggles('lock', 'appearance', 'links', 'reset', 'exit');
    heading('Integration');
    toggles('pauseSync');
  }
}
