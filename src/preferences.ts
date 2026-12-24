import { modes, Mode } from './pages';

const fonts = {
  Sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
  Offen: '"Avenir Next", Verdana, sans-serif',
  Serif: '"New York", Georgia, serif',
  Theme: 'var(--font-text)'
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

export function preferences(win: Window) {
  let saved: Partial<Prefs> = {};
  try { saved = JSON.parse(win.localStorage.getItem(key) || '{}') ?? {}; } catch {}
  return {
    size: saved.size && saved.size >= minSize && saved.size <= maxSize && saved.size % 2 === 0
      ? Number(saved.size) : win.innerWidth < 800 ? 22 : 26,
    font: saved.font && valid(fonts, saved.font) ? saved.font : 'Sans',
    space: saved.space && valid(spacing, saved.space) ? saved.space : 'Normal',
    theme: saved.theme && valid(themes, saved.theme) ? saved.theme : 'Papier',
    breaks: saved.breaks && valid(modes, saved.breaks) ? saved.breaks : 'hybrid'
  } satisfies Prefs;
}

export function button(parent: HTMLElement, label: string, action: () => void) {
  const el = parent.createEl('button', { text: label, cls: 'sm-button' });
  el.onclick = action;
  return el;
}

export function setupMenu(root: HTMLElement, menu: HTMLElement, override: unknown,
  change: (mode: Mode, rerender: boolean, relayout: boolean) => void) {
  const win = root.ownerDocument.defaultView!;
  const prefs: Prefs = preferences(win);
  const localBreaks = valid(modes, override);
  let mode = localBreaks ? override as Mode : prefs.breaks;
  const refresh: (() => void)[] = [];
  function apply() {
    root.dataset.paper = prefs.theme;
    root.style.setProperty('--sm-size', prefs.size + 'px');
    root.style.setProperty('--sm-font', fonts[prefs.font]);
    root.style.setProperty('--sm-leading', String(spacing[prefs.space]));
    refresh.forEach(fn => fn());
  }
  function save(rerender = false, relayout = true) {
    try { win.localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
    apply();
    change(mode, rerender, relayout);
  }
  function row(name: string) {
    menu.createDiv({ cls: 'sm-label', text: name });
    return menu.createDiv({ cls: 'sm-row' });
  }
  const sizes = row('Schriftgröße');
  const smaller = button(sizes, 'A−', () => { prefs.size = Math.max(minSize, prefs.size - 2); save(); });
  const value = sizes.createSpan();
  const larger = button(sizes, 'A+', () => { prefs.size = Math.min(maxSize, prefs.size + 2); save(); });
  refresh.push(() => {
    value.textContent = prefs.size + ' px';
    smaller.disabled = prefs.size <= minSize;
    larger.disabled = prefs.size >= maxSize;
  });
  function choices<K extends Exclude<keyof Prefs, 'size'>>(field: K, name: string,
    options: Record<Prefs[K], string | number>) {
    const group = row(name);
    for (const option of Object.keys(options) as Prefs[K][]) {
      const item = button(group, field === 'breaks' ? String(options[option]) : option, () => {
        if ((field === 'breaks' ? mode : prefs[field]) === option) return;
        const previous = mode;
        if (field === 'breaks') mode = option as Mode;
        if (field !== 'breaks' || !localBreaks) prefs[field] = option;
        // A paper colour never changes the page geometry, so it needs no new pagination.
        save((previous === 'hr') !== (mode === 'hr'), field !== 'theme');
      });
      if (field === 'theme') item.style.setProperty('--swatch', String(options[option]));
      refresh.push(() => item.setAttribute('aria-pressed',
        String((field === 'breaks' ? mode : prefs[field]) === option)));
    }
  }
  choices('font', 'Schriftart', fonts);
  choices('theme', 'Thema', themes);
  choices('space', 'Abstand', spacing);
  choices('breaks', 'Seitenumbruch', modes);
  apply();
  return mode;
}
