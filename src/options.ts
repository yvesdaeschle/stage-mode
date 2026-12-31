import { App, Plugin, PluginSettingTab, Setting, type SettingDefinitionItem, type SettingGroupItem } from 'obsidian';
import { messages } from './i18n';
import { deviceSettings, isDeviceSetting, preferences, setDevicePreference, type DeviceSetting } from './preferences';

export const clockModes = ['off', 'timer', 'time'] as const;
export type ClockMode = typeof clockModes[number];

export function clockLabels(): Record<ClockMode, string> {
  const t = messages();
  return { off: t.clockOff, timer: t.clockTimer, time: t.clockTime };
}

export const keys = [
  'bibleZoom',
  'biblePreview',
  'autoBible',
  'cues',
  'notes',
  'smart',
  'preview',
  'progress',
  'clock',
  'recording',
  'sectionTime',
  'highlight',
  'awake',
  'appearance',
  'links',
  'reset',
  'exit',
  'lock',
] as const;

export type SwitchKey = typeof keys[number];
export type ToggleKey = Exclude<SwitchKey, 'clock'>;
export type Options = Record<ToggleKey, boolean> & { clock: ClockMode; warning: number; folder: string; embed: boolean; quality: 'speech' | 'high' };

export function switchLabel(key: SwitchKey): [string, string] {
  const t = messages();
  switch (key) {
    case 'bibleZoom': return [t.swBibleZoomName, t.swBibleZoomDesc];
    case 'biblePreview': return [t.swBiblePreviewName, t.swBiblePreviewDesc];
    case 'autoBible': return [t.swAutoBibleName, t.swAutoBibleDesc];
    case 'cues': return [t.swCuesName, t.swCuesDesc];
    case 'notes': return [t.swNotesName, t.swNotesDesc];
    case 'smart': return [t.swSmartName, t.swSmartDesc];
    case 'preview': return [t.swPreviewName, t.swPreviewDesc];
    case 'progress': return [t.swProgressName, t.swProgressDesc];
    case 'recording': return [t.recording, t.recordingDesc];
    case 'sectionTime': return [t.swSectionTimeName, t.swSectionTimeDesc];
    case 'clock': return [t.swClockName, t.swClockDesc];
    case 'highlight': return [t.swHighlightName, t.swHighlightDesc];
    case 'awake': return [t.swAwakeName, t.swAwakeDesc];
    case 'appearance': return [t.swAppearanceName, t.swAppearanceDesc];
    case 'links': return [t.swLinksName, t.swLinksDesc];
    case 'reset': return [t.swResetName, t.swResetDesc];
    case 'exit': return [t.swExitName, t.swExitDesc];
    case 'lock': return [t.swLockName, t.swLockDesc];
  }
}

export const defaults: Options = {
  bibleZoom: true,
  biblePreview: true,
  cues: true,
  notes: true,
  smart: true,
  warning: 120,
  awake: true,
  appearance: true,
  autoBible: false,
  progress: true,
  clock: 'timer',
  recording: false,
  folder: 'Stage Mode/Aufnahmen',
  embed: false,
  quality: 'speech',
  sectionTime: false,
  highlight: true,
  links: true,
  reset: true,
  exit: true,
  preview: false,
  lock: false,
};

export function options(
  saved: Record<string, unknown> | null | undefined,
  base: Options = defaults,
): Options {
  const result = { ...base };
  for (const k of keys) {
    if (k === 'clock') continue;
    const value = saved?.[k];
    if (typeof value === 'boolean') result[k] = value;
  }
  const clock = saved?.clock;
  if (typeof clock === 'boolean') result.clock = clock ? 'timer' : 'off';
  else if (typeof clock === 'string' && (clockModes as readonly string[]).includes(clock)) {
    result.clock = clock as ClockMode;
  }
  const warning = saved?.warning;
  if (typeof warning === 'number' && Number.isFinite(warning) && warning >= 0) {
    result.warning = warning;
  }
  if (typeof saved?.folder === 'string') result.folder = saved.folder;
  if (typeof saved?.embed === 'boolean') result.embed = saved.embed;
  if (saved?.quality === 'high' || saved?.quality === 'speech') result.quality = saved.quality;
  return result;
}

export class StageSettings extends PluginSettingTab {
  override icon = 'presentation';

  constructor(
    app: App,
    plugin: Plugin,
    private prefs: Options,
    private save: () => Promise<void>,
  ) {
    super(app, plugin);
  }

  override getControlValue(key: string): unknown {
    if (isDeviceSetting(key)) return preferences(this.settingsWindow)[key];
    if (key === 'warning' || key === 'folder' || key === 'quality' || key === 'embed') return this.prefs[key];
    if ((keys as readonly string[]).includes(key)) return this.prefs[key as SwitchKey];
    return undefined;
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    if (isDeviceSetting(key)) {
      setDevicePreference(this.settingsWindow, key, value);
      return;
    }
    if (key === 'folder' && typeof value === 'string') this.prefs.folder = value;
    else if (key === 'quality' && (value === 'speech' || value === 'high')) this.prefs.quality = value;
    else if (key === 'embed' && typeof value === 'boolean') this.prefs.embed = value;
    else if (key === 'clock') {
      if (typeof value === 'string' && (clockModes as readonly string[]).includes(value)) {
        this.prefs.clock = value as ClockMode;
        await this.save();
      }
      return;
    }
    else if (key === 'warning') {
      if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
        this.prefs.warning = value;
        await this.save();
      }
      return;
    }
    else if ((keys as readonly string[]).includes(key) && typeof value === 'boolean') {
      this.prefs[key as ToggleKey] = value;
    } else return;
    await this.save();
  }

  override getSettingDefinitions(): SettingDefinitionItem[] {
    const t = messages();
    const toggle = (key: ToggleKey): SettingGroupItem => {
      const [name, desc] = switchLabel(key);
      return { name, desc, control: { type: 'toggle', key, defaultValue: defaults[key] } };
    };
    const [clockName, clockDesc] = switchLabel('clock');
    const device = deviceSettings();
    const dropdown = (key: DeviceSetting): SettingGroupItem => {
      const { name, defaultValue, options } = device[key];
      return { name, control: { type: 'dropdown', key, defaultValue, options } };
    };
    return [
      {
        type: 'group',
        id: 'display',
        heading: t.groupDisplay,
        items: [
          { id: 'intro', name: t.settingsIntro, desc: undefined, searchable: false },
          dropdown('font'),
          dropdown('space'),
          dropdown('breaks'),
          toggle('smart'),
          toggle('preview'),
          toggle('progress'),
          toggle('highlight'),
          toggle('awake'),
        ],
      },
      {
        type: 'group',
        id: 'time',
        heading: t.groupTime,
        items: [
          {
            name: clockName,
            desc: clockDesc,
            control: {
              type: 'dropdown',
              key: 'clock',
              defaultValue: defaults.clock,
              options: clockLabels(),
            },
          },
          dropdown('clockPosition'),
          toggle('sectionTime'),
          {
            name: t.warningName,
            desc: t.warningDesc,
            control: {
              type: 'number',
              key: 'warning',
              defaultValue: defaults.warning,
              min: 0,
              step: 1,
              validate: value => {
                if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
                  return t.warningInvalid;
                }
              },
            },
          },
        ],
      },
      {
        type: 'group',
        id: 'audio',
        heading: t.recording,
        items: [
          toggle('recording'),
          { name: t.folder, control: { type: 'text', key: 'folder', defaultValue: defaults.folder } },
          { name: t.embed, control: { type: 'toggle', key: 'embed', defaultValue: false } },
          { name: t.quality, control: { type: 'dropdown', key: 'quality', defaultValue: 'speech',
            options: { speech: t.speech, high: t.high } } },
        ],
      },
      {
        type: 'group',
        id: 'scripture',
        heading: t.groupScripture,
        items: [toggle('autoBible'), toggle('bibleZoom'), toggle('biblePreview'), toggle('cues')],
      },
      {
        type: 'group',
        id: 'notes',
        heading: t.groupNotes,
        items: [toggle('notes')],
      },
      {
        type: 'group',
        id: 'lock',
        heading: t.groupLock,
        items: [toggle('lock'), toggle('appearance'), toggle('links'), toggle('reset'), toggle('exit')],
      },
    ];
  }

  private get settingsWindow(): Window {
    return this.containerEl.ownerDocument.defaultView ?? window;
  }

  /** Fallback for Obsidian versions prior to 1.13.0. */
  override display(): void {
    const t = messages();
    this.containerEl.empty();
    this.containerEl.addClass('stage-mode-settings');
    this.containerEl.createEl('p', { text: t.settingsIntro });
    const heading = (name: string) => {
      new Setting(this.containerEl).setName(name).setHeading();
    };
    const toggles = (...names: ToggleKey[]) => {
      for (const k of names) {
        const [name, desc] = switchLabel(k);
        new Setting(this.containerEl).setName(name).setDesc(desc).addToggle(toggle =>
          toggle.setValue(this.prefs[k]).onChange(async value => {
            this.prefs[k] = value;
            await this.save();
          }));
      }
    };
    const device = deviceSettings();
    const dropdown = (key: DeviceSetting) => {
      const { name, options } = device[key];
      new Setting(this.containerEl).setName(name).addDropdown(control =>
        control.addOptions(options).setValue(preferences(this.settingsWindow)[key])
          .onChange(value => setDevicePreference(this.settingsWindow, key, value)));
    };
    heading(t.groupDisplay);
    dropdown('font');
    dropdown('space');
    dropdown('breaks');
    toggles('smart', 'preview', 'progress', 'highlight', 'awake');
    heading(t.groupTime);
    const [clockName, clockDesc] = switchLabel('clock');
    new Setting(this.containerEl).setName(clockName).setDesc(clockDesc).addDropdown(d =>
      d.addOptions(clockLabels()).setValue(this.prefs.clock).onChange(async value => {
        if (!(clockModes as readonly string[]).includes(value)) return;
        this.prefs.clock = value as ClockMode;
        await this.save();
      }));
    dropdown('clockPosition');
    toggles('sectionTime');
    new Setting(this.containerEl).setName(t.warningName).setDesc(t.warningDesc).addText(input => {
      input.setValue(String(this.prefs.warning));
      input.inputEl.type = 'number';
      input.inputEl.min = '0';
      input.inputEl.step = '1';
      input.inputEl.inputMode = 'numeric';
      input.onChange(async value => {
        const trimmed = value.trim();
        const valid = /^\d+$/.test(trimmed) && Number.isSafeInteger(Number(trimmed));
        input.inputEl.setAttribute('aria-invalid', String(!valid));
        if (!valid) return;
        this.prefs.warning = Number(trimmed);
        await this.save();
      });
    });
    heading(t.recording);
    toggles('recording');
    new Setting(this.containerEl).setName(t.folder).addText(input =>
      input.setValue(this.prefs.folder).onChange(value => this.setControlValue('folder', value)));
    new Setting(this.containerEl).setName(t.embed).addToggle(toggle =>
      toggle.setValue(this.prefs.embed).onChange(value => this.setControlValue('embed', value)));
    new Setting(this.containerEl).setName(t.quality).addDropdown(dropdown =>
      dropdown.addOptions({ speech: t.speech, high: t.high }).setValue(this.prefs.quality)
        .onChange(value => this.setControlValue('quality', value)));
    heading(t.groupScripture);
    toggles('autoBible', 'bibleZoom', 'biblePreview', 'cues');
    heading(t.groupNotes);
    toggles('notes');
    heading(t.groupLock);
    toggles('lock', 'appearance', 'links', 'reset', 'exit');
  }
}
