import { reference } from './scripture';
import { setIcon } from 'obsidian';
import type { Options } from './options';
import { button } from './preferences';

const heading = 'h1,h2,h3,h4,h5,h6';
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

export function cards(group: HTMLElement, prefs: Options, layout: (anchor: HTMLElement) => void) {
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
    if (prefs.view === 'Disposition' && !reading) {
      const fold = button(title, '+', () => {
        const folded = el.classList.toggle('sm-collapsed');
        fold.textContent = folded ? '+' : '−';
        fold.setAttribute('aria-expanded', String(!folded));
        layout(el);
      });
      fold.addEventListener('click', event => event.stopPropagation());
      fold.classList.add('sm-expand');
      fold.ariaLabel = 'Bibeltext ein- oder ausklappen';
      fold.setAttribute('aria-expanded', 'false');
      el.classList.add('sm-collapsed');
    }
  });
  if (prefs.bibleZoom) setBibleZoom(group, true);
  if (prefs.view === 'Manuskript') return;
  let hidden: HTMLElement[] = [];
  for (const node of Array.from(group.children) as HTMLElement[]) {
    const list = node.matches('ul,ol') || node.querySelector(':scope > ul,:scope > ol');
    const marked = Array.from(node.querySelectorAll('strong,mark'));
    if (node.querySelector('.internal-embed,img,.callout') || node.matches(heading) || node.querySelector(heading + ',.sm-cue,.sm-read,.sm-verse') ||
      node.matches('.callout,img,.internal-embed') || (prefs.view === 'Disposition' && (list || marked.length))) {
      hidden = [];
      continue;
    }
    const summary = marked.map(m => m.textContent).join(' · ');
    if (summary) hidden = [];
    if (!hidden.length) {
      const targets = hidden;
      const toggle = button(group, summary || 'Details', () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open));
        toggle.textContent = (summary || 'Details') + (open ? ' −' : ' +');
        targets.forEach(el => el.classList.toggle('sm-folded', !open));
        layout(toggle);
      });
      toggle.addClass('sm-details');
      toggle.textContent += ' +';
      toggle.setAttribute('aria-expanded', 'false');
      node.before(toggle);
    }
    hidden.push(node);
    node.addClass('sm-folded');
    if (summary) hidden = [];
  }
}
