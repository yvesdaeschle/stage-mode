import { App, Component, MarkdownRenderer } from 'obsidian';
import { findBook, findPassages } from './bibleRef';
import { messages } from './i18n';

const singleChapter = /^(?:Obadja|Philemon|[23]\.\s*Johannes|Judas)$/i;

function parse(target: string) {
  const match = /^(.*\/)?([^/#:]+?)(?:\s+(\d{1,3}))?(?:\.md)?[#:](.+)$/.exec(target.split('|')[0].trim());
  if (!match) return;
  const [, folder = '', name, number, raw] = match;
  // Known books and abbreviations resolve to their full name; anything else is a plain note name.
  const known = findBook(name);
  const book = known?.name ?? name;
  const single = known ? known.chapters === 1 : singleChapter.test(book);
  const chapter = Number(number ?? (single ? 1 : 0));
  if (!chapter || chapter > (known?.chapters ?? 150) || (single && chapter !== 1)) return;
  const spec = raw.trim().replace(/[–—‑]/g,'-').replace(/\s*([,:-])\s*/g,'$1');
  const ranges = [];
  for (const part of spec.split(',')) {
    const m = /^(\d{1,3})(?:-(?:(\d{1,3}):)?(\d{1,3}))?$/.exec(part);
    if (!m) return;
    const start = Number(m[1]), end = Number(m[3] ?? m[1]), last = Number(m[2] ?? chapter);
    if (!start || !end || start > 176 || end > 176 || last < chapter || last > (known?.chapters ?? 150) ||
        (last === chapter && end < start) || (last !== chapter && (single || spec.includes(',')))) return;
    ranges.push({start,end,last});
  }
  const title = single ? book : book + ' ' + chapter;
  const original = number ? name + ' ' + number : name;
  return {folder, title, original, single, chapter, ranges, label:spec.replace(/-/g,'–').replace(/,/g,', ')};
}

// A shorthand is either the complete title or the only paragraph under
// Obsidian's default title. Never consume a link, embed or authored verse text.
export function preparePassage(card: HTMLElement, title: HTMLElement) {
  const content = card.querySelector<HTMLElement>(':scope > .callout-content');
  if (title.children.length || content?.querySelector(':not(p)') || (content?.children.length ?? 0) > 1) return;
  const label = title.textContent?.trim() ?? '';
  const body = content?.textContent?.trim() ?? '';
  const implicit = !label || label.toLowerCase() === card.dataset.callout;
  if (!implicit && body) return;
  const text = implicit ? body : label;
  const prefix = /^(?:lies|read)\s+/i.exec(text)?.[0] ?? '';
  const citation = text.slice(prefix.length);
  const hit = findPassages(citation)[0];
  if (!hit || hit.text !== citation) return;
  const { book, chapter } = hit.reference;
  const spec = citation.replace(/^(?:\d+\.?\s*)?[^\d]+/, '')
    .replace(/^\d+\s*[:,.#]\s*/, '');
  const target = book.name + (book.chapters === 1 ? '' : ' ' + chapter) + '#' + spec;
  const ref = parse(target);
  if (!ref) return;
  title.textContent = prefix + ref.title + (ref.single ? ' ' : ':') + ref.label;
  const slot = content ?? card.createDiv('callout-content');
  slot.empty();
  slot.dataset.smPassage = target;
}

function embeds(card: HTMLElement) {
  return Array.from(card.querySelectorAll<HTMLElement>('.internal-embed[src]'))
    .filter(el => el.closest('.callout') === card && !el.parentElement?.closest('.internal-embed'))
    .map(el => ({el, ref:parse(el.getAttribute('src')!)}));
}

export function reference(card: HTMLElement) {
  let title = '', previous = '';
  for (const {ref} of embeds(card)) {
    if (!ref) continue;
    const separator = ref.single ? ' ' : ':';
    title += (ref.title === previous ? ', ' : (previous ? ' · ' : '') + ref.title + separator) + ref.label;
    previous = ref.title;
  }
  return title;
}

function verses(markdown: string) {
  const map = new Map<number,string>();
  const normalized = markdown.replace(/\r\n?/g, '\n');
  // Bible Study Companion uses level five for stanza markers, even mid-verse.
  const source = /^######[ \t]+\d+[ \t]*$/m.test(normalized)
    ? normalized.replace(/^#####[ \t]+.*(?:\n|$)/gm,'') : normalized;
  const headings = [...source.matchAll(/^#{1,6}[ \t]+(.+)$/gm)];
  headings.forEach((heading, i) => {
    const label = heading[1].trim();
    if (/^\d{1,3}$/.test(label) && Number(label) <= 176) {
      map.set(Number(label), source.slice(heading.index + heading[0].length, headings[i+1]?.index).trim());
    }
  });
  return map;
}

// One cache per presentation render. Obsidian itself only resolves individual headings.
export function scriptureLoader(app: App, source: string, owner: Component) {
  const cache = new Map<string,Promise<Map<number,string>>>();
  let cancelled = false;
  owner.register(() => { cancelled = true; });
  const resolve = (path: string) => app.metadataCache.getFirstLinkpathDest(path, source);

  return async (group: HTMLElement) => {
    for (const card of group.querySelectorAll<HTMLElement>('.sm-bible')) {
      const slot = card.querySelector<HTMLElement>(':scope > .callout-content[data-sm-passage]');
      const passages = slot ? [{el:slot, ref:parse(slot.dataset.smPassage!)}] : embeds(card);
      for (const {el,ref} of passages) {
        if (cancelled) return;
        if (!ref) continue;
        // A comma lists discrete verses here, even when a companion treats it as a range.
        const useCompanion = () => !ref.folder && ref.ranges.length === 1 &&
          !!el.querySelector('.bsc-scripture-embed:not(.is-missing)');
        if (useCompanion()) continue;
        const body = group.ownerDocument.createElement('div');
        body.className = 'sm-verses';
        const seen = new Set<string>();
        let lastVerse: {chapter: number; number: number} | null = null;
        let resolved = false;
        try {
          // Prefer the actual link over an alias. Resolve later chapters in that same edition.
          const firstFile = resolve(ref.folder + ref.original) ??
            (ref.title === ref.original ? null : resolve(ref.folder + ref.title));
          if (!firstFile) continue;
          for (const {start,end,last} of ref.ranges) {
            let isNewRange = lastVerse !== null;
            for (let ch = ref.chapter; ch <= last; ch++) {
              const initial = ch === ref.chapter;
              const path = firstFile.path.replace(/\.md$/i,'').replace(/\d+$/, String(ch));
              const file = initial ? firstFile : resolve(path);
              if (!file || (!initial && file.path.normalize() !== (path + '.md').normalize())) {
                body.createDiv({text:path + ' ' + messages().passageNotFound});
                continue;
              }
              if (!cache.has(file.path)) cache.set(file.path, app.vault.cachedRead(file).then(verses));
              const map = await cache.get(file.path)!;
              if (cancelled) return;
              if (!map.size) {
                body.createDiv({text:path + ' ' + messages().noVerseHeadings});
                continue;
              }
              resolved = true;
              const first = initial ? start : 1;
              const limit = ch === last ? end : Math.max(first,...map.keys());
              for (let n = first; n <= limit; n++) {
                const key = ch + ':' + n;
                if (seen.has(key)) continue;
                seen.add(key);
                if (isNewRange && lastVerse && (lastVerse.chapter !== ch || n !== lastVerse.number + 1)) {
                  body.createDiv({cls:'sm-verse-rule', attr:{'aria-hidden':'true'}});
                }
                isNewRange = false;
                lastVerse = {chapter: ch, number: n};
                const row = body.createDiv('sm-verse-row');
                row.createSpan({cls:'sm-vnum', text:!initial && n === 1 ? key : String(n)});
                const text = map.get(n);
                if (text) {
                  await MarkdownRenderer.render(app, text, row.createDiv('sm-verse-text'), file.path, owner);
                  if (cancelled) return;
                } else row.createSpan({text:messages().verseNotFound});
              }
            }
          }
          // Leave unresolved embeds to Obsidian or Bible Study Companion.
          if (resolved && !useCompanion()) {
            if (slot) slot.replaceChildren(body);
            else el.replaceWith(body);
          }
        } catch (error) {
          console.warn('Stage Mode: could not load Bible passage', error);
        }
      }
    }
  };
}
