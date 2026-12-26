export const modes = { hybrid: 'Hybrid', h2: 'H2', auto: 'Auto', hr: '---' };
export type Mode = keyof typeof modes;

export function sections(markdown: string, mode: Mode) {
  const body = markdown.replace(/^\uFEFF?---[ \t]*\r?\n(?:[\s\S]*?\r?\n)??---[ \t]*(?:\r?\n|$)/, '');
  const lines = body.split(/\r?\n/);
  const chunks = [''];
  const refs = [new Set<string>()];
  const definitions = new Map<string, { chunk: number, text: string }>();
  let chunk = 0, fence = '', comment = false;
  function split() {
    chunks.push('');
    refs.push(new Set());
    chunk++;
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = '';
    } else if (!comment && marker && (marker[1][0] === '~' || !marker[2].includes('`'))) {
      fence = marker[1];
    } else if (!comment && mode === 'hr' && /^ {0,3}---[ \t]*$/.test(line)) {
      split();
      continue;
    } else if (comment || !/^(?: {4}| {0,3}\t)/.test(line)) {
      const def = !comment && /^ {0,3}\[\^([^\]]+)\]:/.exec(line);
      if (def) {
        let end = i + 1;
        while (end < lines.length && /^(?: {4}|\t)/.test(lines[end])) end++;
        definitions.set(def[1], { chunk, text: lines.slice(i, end).join('\n') });
      }
      let from = 0;
      const blockquote = /^ {0,3}>/.test(line);
      const tokens = /\\.|`+|%%|<!-- page -->|\[\^([^\]]+)\]/g;
      for (let match; (match = tokens.exec(line));) {
        const token = match[0];
        if (token === '%%') comment = !comment;
        else if (comment) continue;
        else if (token.startsWith('`')) {
          // A code span ends at a run of exactly the same length.
          const runs = /`+/g;
          runs.lastIndex = tokens.lastIndex;
          for (let end; (end = runs.exec(line));) {
            if (end[0] === token) { tokens.lastIndex = runs.lastIndex; break; }
          }
        } else if (token === '<!-- page -->') {
          if (blockquote) continue;
          chunks[chunk] += line.slice(from, match.index);
          split();
          from = tokens.lastIndex;
        } else if (match[1]) refs[chunk].add(match[1]);
      }
      chunks[chunk] += line.slice(from) + '\n';
      continue;
    }
    chunks[chunk] += line + '\n';
  }
  return chunks.map((text, i) => {
    for (const id of refs[i]) {
      const def = definitions.get(id);
      if (def && def.chunk !== i) text += '\n' + def.text + '\n';
    }
    return text;
  }).filter(chunk => chunk.trim());
}

export interface Block {
  el: HTMLElement;
  key: string;
  heading: number;
  start: boolean;
  top: number;
  height: number;
  keep?: boolean;
  paragraph?: boolean;
  list?: Element | null;
}

export function blocks(group: Element): HTMLElement[] {
  return Array.from(group.children as HTMLCollectionOf<HTMLElement>).flatMap(el => {
    const list = el.matches('ul,ol') ? el :
      el.querySelector<HTMLElement>(':scope > :is(ul,ol):only-child');
    if (!list) return [el];
    const items = Array.from(list.querySelectorAll<HTMLLIElement>(':scope > li'));
    if (!items.length) return [el];
    el.classList.add('sm-list');
    for (const item of items) item.classList.add('sm-item');
    if (list.tagName === 'OL') {
      const ol = list as HTMLOListElement;
      let value = ol.reversed && !ol.hasAttribute('start') ? items.length : ol.start;
      for (const item of items) {
        if (item.hasAttribute('value')) value = item.value;
        item.value = value;
        value += ol.reversed ? -1 : 1;
      }
    }
    return items;
  });
}

export function measure(groups: HTMLElement[][], smart = false): Block[] {
  const counts = new Map<string, number>();
  return groups.flatMap(group => group.filter(el => el.getClientRects().length).map((el, i) => {
    const title = el.matches('h1,h2,h3,h4,h5,h6') ? el :
      el.querySelector(':scope > :is(h1,h2,h3,h4,h5,h6)');
    const text = el.textContent?.trim() ?? '';
    const occurrence = (counts.get(text) ?? 0) + 1;
    counts.set(text, occurrence);
    const cue = smart ? el.querySelector('.sm-cue,.sm-read') : null;
    return {
      el, key: occurrence + ':' + text, heading: title ? Number(title.tagName[1]) : 0,
      paragraph: smart && (el.matches('p,blockquote') || !!el.querySelector(':scope > :is(p,blockquote):only-child')),
      keep: !!cue && text === cue.textContent?.trim(),
      list: smart ? el.closest('.sm-list') : null,
      start: i === 0, top: el.getBoundingClientRect().top, height: el.offsetHeight
    };
  }));
}

const bottom = (block: Block) => block.top + block.height;

// Only redistribute a sparse final page. Never change the number of pages,
// cross an explicit break, or trade one orphan for another.
function balanceTail(left: Block[], right: Block[], limit: number) {
  const end = bottom(right[right.length - 1]);
  const tail = end - right[0].top;
  if (tail >= limit / 3 || left.length < 2) return;
  const list = right[0].list;
  const last = left[left.length - 1];
  if (list) {
    if (last.list !== list || right.some(b => b.list !== list)) return;
  } else if (right.length !== 1 || !right[0].paragraph || right[0].keep) return;

  let cut = left.length;
  let gap = bottom(last) - left[0].top - tail;
  for (let i = left.length - 1; i > 0; i--) {
    const b = left[i], prev = left[i - 1];
    if (list ? b.list !== list : !b.paragraph && !b.list) break;
    const before = bottom(prev) - left[0].top, after = end - b.top;
    if (before < limit / 2 || after > limit) break;
    if (prev.heading || prev.keep || b.keep) continue;
    // Keep an unrelated list intact. Leave at least two items of a split list.
    if (list ? prev.list !== list || left[i - 2]?.list !== list : b.list && prev.list === b.list) continue;
    const difference = Math.abs(before - after);
    if (difference < gap) { cut = i; gap = difference; }
  }
  if (cut < left.length) right.unshift(...left.splice(cut));
}

function relatedStart(page: Block[], start: number, end: number, limit: number) {
  while (start > 0) {
    const prev = page[start - 1];
    if (prev.heading || (prev.keep && end - prev.top <= limit)) start--;
    else break;
  }
  return start;
}

export function paginate(blocks: Block[], mode: Mode, limit: number, splitParts = false) {
  const pages: Block[][] = [];
  let page: Block[] = [];
  const flush = () => {
    if (page.length) pages.push(page);
    page = [];
  };
  const automatic = mode === 'auto' || mode === 'hybrid';
  // Track each list's full vertical span so only short lists that fit on one
  // page stay together across a page break; long lists split where they overflow
  // instead of pulling earlier items off and leaving a nearly empty page behind.
  const listBottom = new Map<Element, number>();
  if (automatic) {
    for (const block of blocks) {
      if (block.list) {
        listBottom.set(block.list, Math.max(listBottom.get(block.list) ?? -Infinity, bottom(block)));
      }
    }
  }
  const forced = (block: Block) => block.start ||
    (block.heading === 2 && (splitParts || mode === 'h2' || mode === 'hybrid'));
  for (const block of blocks) {
    if (forced(block) && (block.start || !(page.length === 1 && page[0].heading === 1))) flush();
    if (automatic && page.length && bottom(block) - page[0].top > limit) {
      let cut = page.length;
      if (block.list && page[cut - 1].list === block.list) {
        let listStart = cut;
        while (listStart > 0 && page[listStart - 1].list === block.list) listStart--;
        if (listStart > 0) {
          const end = listBottom.get(block.list) ?? bottom(block);
          const candidate = relatedStart(page, listStart, end, limit);
          if (candidate > 0 && end - page[candidate].top <= limit) cut = candidate;
        }
      }
      // Keep trailing headings and standalone cues with their following content.
      if (cut === page.length) {
        const candidate = relatedStart(page, cut, bottom(block), limit);
        if (candidate > 0) {
          cut = candidate;
        } else {
          // Avoid pulling a leading heading + cue run into a scrolling page;
          // carry only directly trailing headings with the overflowing block.
          while (cut > 0 && page[cut - 1].heading) cut--;
        }
      }
      // A subheading with just a short lead-in reads better with the first
      // full paragraph, provided enough content remains on this page.
      if (cut === page.length && cut > 2 && block.paragraph && page[cut - 1].paragraph &&
          page[cut - 1].height < limit / 5 && page[cut - 2].heading >= 3) {
        const start = relatedStart(page, cut - 1, bottom(block), limit);
        if (start > 0 && bottom(page[start - 1]) - page[0].top >= limit / 2 &&
            bottom(block) - page[start].top <= limit) cut = start;
      }
      const carry = page.splice(cut);
      flush();
      page = carry;
    }
    page.push(block);
    if (automatic && !block.heading && block.height > limit) flush();
  }
  flush();
  if (automatic) {
    for (let i = 1; i < pages.length; i++) {
      if (!forced(pages[i][0]) && (i === pages.length - 1 || forced(pages[i + 1][0])))
        balanceTail(pages[i - 1], pages[i], limit);
    }
  }
  return pages.length ? pages : [[]];
}
