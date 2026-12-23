import { App, Plugin, PluginSettingTab, Setting } from 'obsidian';

export const views = ['Manuskript', 'Disposition', 'Kurzfassung'] as const;
export type View = typeof views[number];
export const switches = {
  plan: ['Abschnittszeiten', 'Zeitangaben wie (5 Min.) in ##-Überschriften auswerten.'],
  outline: ['Zeitplan in der Gliederung', 'Abschnittsdauer und direkten Sprung zum nächsten Hauptpunkt anzeigen.'],
  bibleZoom: ['Bibelstellen durch Tippen vergrößern', 'Auf den Titel tippen, um die Leseansicht zu öffnen.'],
  biblePreview: ['Nächste Lesestelle ankündigen', 'Die erste Lesestelle der nächsten Seite am unteren Rand anzeigen.'],
  autoBible: ['Bibelstellen automatisch erkennen', 'Deutsche Buchnamen mit Kapitel und Vers markieren, „Lies …“ besonders betonen.'],
  cues: ['Regiehinweise', 'Einträge wie [Pause], [Bild 1] und [Warten] hervorheben.'],
  smart: ['Zusammenhängende Karten', 'Kurze Listen und Regiehinweise beim Blättern zusammenhalten.'],
  preview: ['Nächste Zeile', 'Am unteren Rand den Anfang der nächsten Seite zeigen.'],
  practice: ['Probenmodus anbieten', 'Eine Probe über das Aa-Menü starten und auswerten.'],
  pauseSync: ['Sync Engine pausieren', 'Nur bei Leerlauf für die Dauer des Vortrags entladen und anschließend neu laden. Laufende Abgleiche bleiben aktiv.'],
  history: ['Proben lokal speichern', 'Bis zu drei Auswertungen je Notiz auf diesem Gerät speichern.'],
  progress: ['Fortschrittsbalken', 'Zeigt den Seitenfortschritt am unteren Rand.'],
  clock: ['Uhr anzeigen', 'Stoppuhr oder Countdown im Kopfbereich anzeigen.'],
  highlight: ['Kernaussagen', 'Fettdruck in der Akzentfarbe darstellen.'],
  awake: ['Bildschirm wach halten', 'Wenn das Gerät es unterstützt, den Ruhemodus während des Vortrags verhindern.'],
  appearance: ['Sperre schützt Darstellung', 'Das Aa-Menü bis zum Entsperren ausblenden.'],
  links: ['Sperre schützt Links', 'Links während der Sperre deaktivieren.'],
  reset: ['Sperre schützt die Uhr', 'Langes Drücken setzt die Uhr während der Sperre nicht zurück.'],
  exit: ['Sperre schützt vor Beenden', 'Vor dem Beenden entsperren.'],
  lock: ['Gesperrt starten', 'Links, Einstellungen, Zurücksetzen und Beenden bis zum Entsperren schützen.']
};
export type Options = Record<keyof typeof switches, boolean> & { view: View; warning: number };
export const defaults: Options = { plan:true, outline:true, bibleZoom:true, biblePreview:true, cues:true, smart:true,
  pauseSync:false, warning:120, awake:true, appearance:true, autoBible:false, progress:true, clock:true, highlight:true, links:true, reset:true, exit:true, preview:false, practice:true, history:false, lock:false, view:'Manuskript' };

export const keys = Object.keys(switches) as (keyof typeof switches)[];
export function options(saved: Partial<Options> | null, base: Options = defaults) {
  const result = { ...base };
  for (const k of keys) if (typeof saved?.[k] === 'boolean') result[k] = saved[k]!;
  if (typeof saved?.warning === 'number' && Number.isFinite(saved.warning) && saved.warning >= 0)
    result.warning = saved.warning;
  if (saved?.view && views.includes(saved.view)) result.view = saved.view;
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
    new Setting(this.containerEl).setName('Startansicht').addDropdown(d => {
      for (const view of views) d.addOption(view, view);
      d.setValue(this.prefs.view).onChange(async v => { this.prefs.view = v as View; await this.save(); });
    });
    const toggles = (...names: (keyof typeof switches)[]) => {
      for (const k of names) {
        const [name, desc] = switches[k];
        new Setting(this.containerEl).setName(name).setDesc(desc).addToggle(t =>
          t.setValue(this.prefs[k]).onChange(async value => { this.prefs[k] = value; await this.save(); }));
      }
    };
    toggles('smart', 'preview', 'progress', 'highlight', 'awake');
    heading('Zeit und Gliederung');
    toggles('clock', 'plan', 'outline');
    new Setting(this.containerEl).setName('Warnung vor Ablauf').setDesc('Restzeit in Sekunden. 0 deaktiviert die Vorwarnung.').addText(t => {
      t.setValue(String(this.prefs.warning));
      t.inputEl.type = 'number';
      t.inputEl.min = '0';
      t.onChange(async value => {
        if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) return;
        this.prefs.warning = Number(value);
        await this.save();
      });
    });
    heading('Bibel und Regie');
    toggles('autoBible', 'bibleZoom', 'biblePreview', 'cues');
    heading('Probe');
    toggles('practice', 'history');
    heading('Sperre');
    toggles('lock', 'appearance', 'links', 'reset', 'exit');
    heading('Integration');
    toggles('pauseSync');
  }
}
