import { App, Component, MarkdownRenderer } from 'obsidian';

const aliases = new Map(Object.entries({
  genesis:'1. Mose', ps:'Psalm', jes:'Jesaja', off:'Offenbarung', mt:'Matthäus',
  joh:'Johannes', mk:'Markus', lk:'Lukas', röm:'Römer', spr:'Sprüche'
}));

function parse(target: string) {
  const match = /^(.*\/)?([^/#:]+?)\s+(\d{1,3})(?:\.md)?[#:](.+)$/.exec(target.split('|')[0].trim());
  if (!match) return;
  const [, folder = '', name, chapter, raw] = match;
  const book = aliases.get(name.toLowerCase()) ?? name.replace(/^([1-5])\.?\s*Mo$/i, '$1. Mose');
  const spec = raw.replace(/\s/g,'').replace(/[–—]/g,'-');
  const ranges = [];
  for (const part of spec.split(',')) {
    const m = /^(\d{1,3})(?:-(?:(\d{1,3}):)?(\d{1,3}))?$/.exec(part);
    if (!m) return;
    const start = Number(m[1]), end = Number(m[3] ?? m[1]), last = Number(m[2] ?? chapter);
    if (!start || !end || start > 176 || end > 176 || !Number(chapter) || last < Number(chapter) || last - Number(chapter) > 149 ||
        (last === Number(chapter) && end < start)) return;
    ranges.push({start,end,last});
  }
  return {folder, book, chapter:Number(chapter), ranges, label:spec.replace(/-/g,'–').replace(/,/g,', ')};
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
    const chapter = ref.book + ' ' + ref.chapter;
    title += (chapter === previous ? ', ' : (previous ? ' · ' : '') + chapter + ':') + ref.label;
    previous = chapter;
  }
  return title;
}

function verses(markdown: string) {
  const map = new Map<number,string>();
  const headings = [...markdown.matchAll(/^#{1,6}[ \t]+(.+)$/gm)];
  headings.forEach((heading, i) => {
    const label = heading[1].trim();
    if (/^\d{1,3}$/.test(label)) {
      map.set(Number(label), markdown.slice(heading.index! + heading[0].length, headings[i+1]?.index).trim());
    }
  });
  return map;
}

// One cache per presentation render. Obsidian itself only resolves individual headings.
export function scriptureLoader(app: App, source: string, owner: Component) {
  const cache = new Map<string,Promise<Map<number,string>>>();
  return async (group: HTMLElement) => {
    for (const card of group.querySelectorAll<HTMLElement>('.sm-bible')) {
      for (const {el,ref} of embeds(card)) {
        if (!ref) continue;
        // A comma lists discrete verses here, even when a companion treats it as a range.
        const useCompanion = () => ref.ranges.length === 1 &&
          (el.matches('.bsc-embed-host') || !!el.querySelector('.jw-scripture-embed'));
        if (useCompanion()) continue;
        const body = group.ownerDocument.createElement('div');
        body.className = 'sm-verses';
        const seen = new Set<string>();
        let resolved = false;
        try {
          for (const {start,end,last} of ref.ranges) {
            for (let ch = ref.chapter; ch <= last; ch++) {
              const path = ref.folder + ref.book + ' ' + ch;
              const file = app.metadataCache.getFirstLinkpathDest(path, source);
              if (!file) {
                body.createDiv({text:path + ' nicht gefunden'});
                continue;
              }
              if (!cache.has(file.path)) cache.set(file.path, app.vault.cachedRead(file).then(verses));
              const map = await cache.get(file.path)!;
              if (!map.size) {
                body.createDiv({text:path + ' ohne Versüberschriften'});
                continue;
              }
              resolved = true;
              const first = ch === ref.chapter ? start : 1;
              const limit = ch === last ? end : Math.max(first,...map.keys());
              for (let n = first; n <= limit; n++) {
                const key = ch + ':' + n;
                if (seen.has(key)) continue;
                seen.add(key);
                const row = body.createDiv('sm-verse-row');
                row.createSpan({cls:'sm-vnum', text:ch !== ref.chapter && n === 1 ? key : String(n)});
                const text = map.get(n);
                if (text) await MarkdownRenderer.render(app, text, row.createDiv('sm-verse-text'), file.path, owner);
                else row.createSpan({text:'Vers nicht gefunden'});
              }
            }
          }
          // Leave unresolved embeds to Obsidian or Bible Study Companion.
          if (resolved && !useCompanion()) el.replaceWith(body);
        } catch (error) {
          console.warn('Stage Mode: Bibelstelle konnte nicht geladen werden', error);
        }
      }
    }
  };
}
