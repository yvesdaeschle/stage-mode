import { reference } from './scripture';
import { setIcon } from 'obsidian';
import type { Options } from './options';

const cue = /\[\s*(Pause|Bild(?:\s+(?:\d+|links|rechts))?|Danke für das Bild|Interview|Loben|Umblättern|Video|Frage|Warten|Betonen|Blickkontakt)\s*\]/gi;

const books = 'Mose|Josua|Richter|Ruth|Samuel|Könige|Chronika|Esra|Nehemia|Esther|Hiob|Psalm(?:en)?|Sprüche|Prediger|Hohes Lied|Jesaja|Jeremia|Klagelieder|Hesekiel|Daniel|Hosea|Joel|Amos|Obadja|Jona|Micha|Nahum|Habakuk|Zephanja|Haggai|Sacharja|Maleachi|Matthäus|Markus|Lukas|Johannes|Apostelgeschichte|Römer|Korinther|Galater|Epheser|Philipper|Kolosser|Thessalonicher|Timotheus|Titus|Philemon|Hebräer|Jakobus|Petrus|Judas|Offenbarung';
const bible = new RegExp(String.raw`\b(?:Lies\s+)?(?:[45]\.\s*Mose|(?:[123]\.\s*)?(?:${books}))\s+\d+:\d+(?:\s*[-–,]\s*\d+)*`, 'gi');

function decorate(node: HTMLElement, pattern: RegExp) {
  const doc = node.ownerDocument;
  const walker = doc.createTreeWalker(node, 4);
  const texts: Text[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (!text.parentElement?.closest('pre,code,a,button,svg,math,.math,.callout,.internal-embed')) texts.push(text);
  }
  for (const text of texts) {
    let pos = 0;
    const frag = doc.createDocumentFragment();
    for (const match of text.data.matchAll(pattern)) {
      frag.append(text.data.slice(pos, match.index));
      const tag = doc.createElement('span');
      tag.className = pattern === cue ? 'sm-cue' : /^lies/i.test(match[0]) ? 'sm-read' : 'sm-verse';
      tag.textContent = match[1] ?? match[0];
      frag.append(tag);
      pos = match.index! + match[0].length;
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
      title.title = 'Leseansicht öffnen';
    } else {
      title.removeAttribute('tabindex');
      title.removeAttribute('title');
    }
  }
}

export function cards(group: HTMLElement, prefs: Options) {
  if (prefs.cues) decorate(group, cue);
  if (prefs.autoBible) decorate(group, bible);
  group.querySelectorAll<HTMLElement>('.callout:is([data-callout="bibel"],[data-callout="lesen"])').forEach(el => {
    const title = el.querySelector<HTMLElement>(':scope > .callout-title');
    if (!title) return;
    const inner = title.querySelector<HTMLElement>('.callout-title-inner');
    const type = el.dataset.callout!;
    if (inner && (!inner.textContent?.trim() || inner.textContent.trim().toLowerCase() === type)) {
      const ref = reference(el);
      if (ref) inner.textContent = ref;
    }
    const label = (inner ?? title).textContent?.trim() ?? '';
    const reading = type === 'lesen' || /^lies\s/i.test(label);
    el.classList.add('sm-bible');
    el.classList.toggle('sm-reading', reading);
    if (reading && !/^lies\s/i.test(label)) el.classList.add('sm-read-prefix');
    const icon = title.querySelector<HTMLElement>('.callout-icon');
    if (icon) setIcon(icon, reading ? 'book-open' : 'book');
  });
  if (prefs.bibleZoom) setBibleZoom(group, true);
}
