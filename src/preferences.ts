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

type Prefs = {
  size: number;
  font: keyof typeof fonts;
  theme: keyof typeof themes;
  space: keyof typeof spacing;
  breaks: Mode;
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

export function preferences(win: Window) {
  const saved = readStored(win);
  const size = typeof saved.size === 'number' ? saved.size : Number.NaN;
  return {
    size: size >= minSize && size <= maxSize && size % 2 === 0
      ? size : win.innerWidth < 800 ? 22 : 26,
    font: valid(fonts, saved.font) ? saved.font as Prefs['font'] : 'Sans',
    space: valid(spacing, saved.space) ? saved.space as Prefs['space'] : 'Normal',
    theme: valid(themes, saved.theme) ? saved.theme as Prefs['theme'] : 'Papier',
    breaks: valid(modes, saved.breaks) ? saved.breaks as Mode : 'hybrid',
  } satisfies Prefs;
}

export function button(parent: HTMLElement, label: string, action: () => void) {
  const el = parent.createEl('button', { text: label, cls: 'sm-button', attr: { type: 'button' } });
  el.onclick = action;
  return el;
}

function optionLabel<K extends Exclude<keyof Prefs, 'size'>>(field: K, option: Prefs[K]): string {
  const t = messages();
  if (field === 'font') {
    const map: Record<keyof typeof fonts, string> = {
      Sans: t.fontSans, Offen: t.fontOpen, Serif: t.fontSerif, Theme: t.fontTheme,
    };
    return map[option as keyof typeof fonts];
  }
  if (field === 'space') {
    const map: Record<keyof typeof spacing, string> = {
      Kompakt: t.spaceCompact, Normal: t.spaceNormal, Luftig: t.spaceAiry,
    };
    return map[option as keyof typeof spacing];
  }
  if (field === 'theme') {
    const map: Record<keyof typeof themes, string> = {
      Papier: t.themePaper, Gelb: t.themeYellow, Hell: t.themeLight, Dunkel: t.themeDark,
    };
    return map[option as keyof typeof themes];
  }
  const map: Record<Mode, string> = {
    hybrid: t.modeHybrid, h2: t.modeH2, auto: t.modeAuto, hr: t.modeHr,
  };
  return map[option as Mode];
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
  change: (mode: Mode, rerender: boolean, relayout: boolean) => void,
) {
  const t = messages();
  const win = root.ownerDocument.defaultView ?? window;
  const prefs: Prefs = preferences(win);
  const localBreaks = valid(modes, override);
  let mode = localBreaks ? override as Mode : prefs.breaks;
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
  function save(rerender = false, relayout = true) {
    try {
      win.localStorage.setItem(key, JSON.stringify(prefs));
    } catch {
      /* Storage may be unavailable in restricted contexts. */
    }
    apply();
    change(mode, rerender, relayout);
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
  const smaller = button(sizes, 'A−', () => { prefs.size = Math.max(minSize, prefs.size - 2); save(); });
  const value = sizes.createSpan();
  value.setAttribute('aria-live', 'polite');
  const larger = button(sizes, 'A+', () => { prefs.size = Math.min(maxSize, prefs.size + 2); save(); });
  refresh.push(() => {
    value.textContent = prefs.size + ' px';
    smaller.disabled = prefs.size <= minSize;
    larger.disabled = prefs.size >= maxSize;
  });
  function choices<K extends Exclude<keyof Prefs, 'size'>>(
    parent: HTMLElement,
    field: K,
    name: string,
    options: Record<Prefs[K], string | number>,
  ) {
    const group = row(parent, field, name);
    for (const option of Object.keys(options) as Prefs[K][]) {
      const item = button(group, optionLabel(field, option), () => {
        if ((field === 'breaks' ? mode : prefs[field]) === option) return;
        const previous = mode;
        if (field === 'breaks') mode = option as Mode;
        if (field !== 'breaks' || !localBreaks) prefs[field] = option;
        // A paper colour never changes the page geometry, so it needs no new pagination.
        save((previous === 'hr') !== (mode === 'hr'), field !== 'theme');
      });
      if (field === 'theme') {
        item.dataset.swatch = option;
        item.setCssProps({ '--swatch': String(options[option]) });
      }
      refresh.push(() => item.setAttribute('aria-pressed',
        String((field === 'breaks' ? mode : prefs[field]) === option)));
    }
  }
  choices(menu, 'theme', t.theme, themes);
  choices(menu, 'breaks', t.pageBreaks, modes);
  const lockButton = button(menu.createDiv('sm-actions'), t.lock, toggleLock);
  const typography = menuSection(menu, t.typography);
  choices(typography, 'font', t.font, fonts);
  choices(typography, 'space', t.spacing, spacing);
  apply();
  return { mode, lockButton };
}
