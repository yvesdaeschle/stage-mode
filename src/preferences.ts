import { messages } from './i18n';
import { modes, Mode } from './pages';

const fonts = {
  Sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
  Offen: '"Avenir Next", Verdana, sans-serif',
  Serif: '"New York", Georgia, serif',
  Theme: 'var(--font-text)',
};
const spacing = { Kompakt: 1.4, Normal: 1.6, Luftig: 1.85 };
const themes = { Papier: '#FAF8F3', Gelb: '#ffffcc', Hell: '#FFFFFF', Dunkel: '#17181B' };
const minSize = 10;
const maxSize = 52;
const key = 'stage-mode-device-prefs';

export type DeviceSetting = 'font' | 'space' | 'breaks' | 'clockPosition';
type Prefs = {
  size: number;
  font: keyof typeof fonts;
  theme: keyof typeof themes;
  space: keyof typeof spacing;
  breaks: Mode;
  clockPosition: 'left' | 'center' | 'right';
};

const valid = (options: object, value: unknown) =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(options, value);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function readStored(win: Window): Partial<Record<keyof Prefs, unknown>> {
  try {
    const parsed: unknown = JSON.parse(win.localStorage.getItem(key) || '{}');
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function savePreferences(win: Window, changes: Partial<Record<keyof Prefs, unknown>>) {
  try {
    win.localStorage.setItem(key, JSON.stringify({ ...readStored(win), ...changes }));
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
}

export function deviceSettings() {
  const t = messages();
  return {
    font: { name: t.font, defaultValue: 'Sans', options: {
      Sans: t.fontSans, Offen: t.fontOpen, Serif: t.fontSerif, Theme: t.fontTheme,
    } },
    space: { name: t.spacing, defaultValue: 'Normal', options: {
      Kompakt: t.spaceCompact, Normal: t.spaceNormal, Luftig: t.spaceAiry,
    } },
    breaks: { name: t.pageBreaks, defaultValue: 'hybrid', options: {
      hybrid: t.modeHybrid, h2: t.modeH2, auto: t.modeAuto, hr: t.modeHr,
    } },
    clockPosition: { name: t.clockPosition, defaultValue: 'center', options: {
      left: t.positionLeft, center: t.positionCenter, right: t.positionRight,
    } },
  } satisfies { [K in DeviceSetting]: {
    name: string; defaultValue: Prefs[K]; options: Record<Prefs[K], string>;
  } };
}

export function setDevicePreference(win: Window, field: DeviceSetting, value: unknown) {
  if (valid(deviceSettings()[field].options, value)) savePreferences(win, { [field]: value });
}

export function isDeviceSetting(key: string): key is DeviceSetting {
  return valid(deviceSettings(), key);
}

export function preferences(win: Window): Prefs {
  const saved = readStored(win);
  const size = typeof saved.size === 'number' ? saved.size : Number.NaN;
  const settings = deviceSettings();
  const choice = <K extends DeviceSetting>(field: K): Prefs[K] => {
    const value = saved[field];
    return valid(settings[field].options, value) ? value as Prefs[K] : settings[field].defaultValue as Prefs[K];
  };
  return {
    size: size >= minSize && size <= maxSize && size % 2 === 0
      ? size : win.innerWidth < 800 ? 22 : 26,
    font: choice('font'),
    space: choice('space'),
    theme: valid(themes, saved.theme) ? saved.theme as Prefs['theme'] : 'Papier',
    breaks: choice('breaks'),
    clockPosition: choice('clockPosition'),
  };
}

export function button(parent: HTMLElement, label: string, action: () => void) {
  const el = parent.createEl('button', { text: label, cls: 'sm-button', attr: { type: 'button' } });
  el.onclick = action;
  return el;
}

export function menuSection(menu: HTMLElement, name: string) {
  const section = menu.createEl('details');
  section.createEl('summary', { text: name });
  return section;
}

export function setupMenu(
  root: HTMLElement,
  menu: HTMLElement,
  override: unknown,
  toggleLock: () => void,
  resize: () => void,
) {
  const t = messages();
  const win = root.ownerDocument.defaultView ?? window;
  const prefs: Prefs = preferences(win);
  const mode = valid(modes, override) ? override as Mode : prefs.breaks;
  const labels = { Papier: t.themePaper, Gelb: t.themeYellow, Hell: t.themeLight, Dunkel: t.themeDark };
  const refresh: (() => void)[] = [];
  function apply() {
    root.dataset.paper = prefs.theme;
    root.setCssProps({
      '--sm-size': prefs.size + 'px',
      '--sm-font': fonts[prefs.font],
      '--sm-leading': String(spacing[prefs.space]),
    });
    refresh.forEach(fn => fn());
  }
  function save(changes: Partial<Pick<Prefs, 'size' | 'theme'>>) {
    Object.assign(prefs, changes);
    savePreferences(win, changes);
    apply();
    if (changes.size !== undefined) resize();
  }
  function row(parent: HTMLElement, id: string, name: string) {
    const label = parent.createDiv({ cls: 'sm-label', text: name });
    label.id = 'sm-menu-' + id;
    const group = parent.createDiv({ cls: 'sm-row' });
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', label.id);
    return group;
  }
  const sizes = row(menu, 'size', t.fontSize);
  const smaller = button(sizes, 'A−', () => save({ size: Math.max(minSize, prefs.size - 2) }));
  const value = sizes.createSpan();
  value.setAttribute('aria-live', 'polite');
  const larger = button(sizes, 'A+', () => save({ size: Math.min(maxSize, prefs.size + 2) }));
  refresh.push(() => {
    value.textContent = prefs.size + ' px';
    smaller.disabled = prefs.size <= minSize;
    larger.disabled = prefs.size >= maxSize;
  });
  const papers = row(menu, 'theme', t.theme);
  for (const theme of Object.keys(themes) as Prefs['theme'][]) {
    const item = button(papers, labels[theme], () => {
      if (prefs.theme !== theme) save({ theme });
    });
    item.dataset.swatch = theme;
    item.setCssProps({ '--swatch': themes[theme] });
    refresh.push(() => item.setAttribute('aria-pressed', String(prefs.theme === theme)));
  }
  const lockButton = button(menu.createDiv('sm-actions'), t.lock, toggleLock);
  apply();
  return { mode, lockButton, clockPosition: prefs.clockPosition };
}
