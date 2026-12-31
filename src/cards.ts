import { preparePassage, reference } from './scripture';
import { findPassages } from './bibleRef';
import { setIcon } from 'obsidian';
import { messages } from './i18n';
import type { Options } from './options';

const cue = /\[\s*(Pause|Bild(?:\s+(?:\d+|links|rechts))?|Danke für das Bild|Interview|Loben|Umblättern|Video|Frage|Warten|Betonen|Blickkontakt)\s*\]/gi;

interface Hit { index: number; length: number; cls: string; label?: string }

function cueHits(text: string): Hit[] {
  return [...text.matchAll(cue)].map(m => ({ index: m.index, length: m[0].length, cls: 'sm-cue', label: m[1] }));
}

const lies = /(?:^|[^\p{L}\p{N}\p{M}_])(Lies[ \t\u00a0\u2009\u202f]+)$/iu;

// „Lies “ right before a passage belongs to it and is emphasised with it.
function bibleHits(text: string): Hit[] {
  return findPassages(text).map(({ index, text: found }) => {
    const sliceStart = Math.max(0, index - 16);
    const prefix = lies.exec(text.slice(sliceStart, index));
    if (prefix) {
      const start = index - prefix[1].length;
      if (start === 0 || !/[\p{L}\p{N}\p{M}_]/u.test(text[start - 1])) {
        return { index: start, length: prefix[1].length + found.length, cls: 'sm-read' };
      }
    }
    return { index, length: found.length, cls: 'sm-verse' };
  });
}

function decorate(node: HTMLElement, find: (text: string) => Hit[]) {
  const doc = node.ownerDocument;
  const walker = doc.createTreeWalker(node, 4);
  const texts: Text[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (!text.parentElement?.closest('pre,code,a,button,svg,math,.math,.callout,.internal-embed,.sm-cue,.sm-verse,.sm-read')) texts.push(text);
  }
  for (const text of texts) {
    let pos = 0;
    const frag = doc.createDocumentFragment();
    for (const hit of find(text.data)) {
      if (hit.index < pos) continue;
      frag.append(text.data.slice(pos, hit.index));
      const tag = doc.createElement('span');
      tag.className = hit.cls;
      tag.textContent = hit.label ?? text.data.slice(hit.index, hit.index + hit.length);
      frag.append(tag);
      pos = hit.index + hit.length;
    }
    if (pos) {
      frag.append(text.data.slice(pos));
      text.replaceWith(frag);
    }
  }
}

export function setBibleZoom(container: HTMLElement, enabled: boolean) {
  for (const title of container.querySelectorAll<HTMLElement>('.sm-bible > .callout-title')) {
    title.classList.toggle('sm-zoom', enabled);
    if (enabled) {
      title.tabIndex = 0;
      title.setAttribute('role', 'button');
      // Hidden hint text instead of a title attribute (hover tooltip).
      if (!title.querySelector('.sm-sr-only'))
        title.createSpan({ cls: 'sm-sr-only', text: messages().openReader });
      title.removeAttribute('title');
    } else {
      title.removeAttribute('tabindex');
      title.removeAttribute('role');
      title.removeAttribute('title');
      title.querySelector('.sm-sr-only')?.remove();
    }
  }
}

export function cards(group: HTMLElement, prefs: Options) {
  if (prefs.cues) decorate(group, cueHits);
  if (prefs.autoBible) decorate(group, bibleHits);
  group.querySelectorAll<HTMLElement>('.callout:is([data-callout="bibel"],[data-callout="b"],[data-callout="lesen"])').forEach(el => {
    const title = el.querySelector<HTMLElement>(':scope > .callout-title');
    if (!title) return;
    const inner = title.querySelector<HTMLElement>('.callout-title-inner');
    const type = el.dataset.callout!;
    if (inner) preparePassage(el, inner);
    if (inner && (!inner.textContent?.trim() || inner.textContent.trim().toLowerCase() === type)) {
      const ref = reference(el);
      if (ref) inner.textContent = ref;
    }
    const label = (inner ?? title).textContent?.trim() ?? '';
    const reading = type === 'lesen' || /^(?:lies|read)\s/i.test(label);
    el.classList.add('sm-bible');
    el.classList.toggle('sm-reading', reading);
    if (reading && !/^(?:lies|read)\s/i.test(label)) {
      el.classList.add('sm-read-prefix');
      if (inner) inner.dataset.readPrefix = messages().readPrefix;
    }
    const icon = title.querySelector<HTMLElement>('.callout-icon');
    if (icon) setIcon(icon, reading ? 'book-open' : 'book');
  });
  if (prefs.bibleZoom) setBibleZoom(group, true);
}
