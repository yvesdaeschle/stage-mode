import { BIBLE_BOOKS, type BibleBook } from './bibleBooks';

/**
 * Reads scripture references out of text — the same rules Bible Study Companion
 * uses, reduced to what a presentation needs: no links, no index, no vault.
 *
 *   1. Mose 1:1     1Mo 49:14-15    Psalm 23         Mt 24#14
 *   1. Mose 49,14   Off 21:3, 4     Jes 1:18; 38:17  1Mo 49:33-50:2
 *
 * Colon, German comma, full stop and hash all separate chapter and verse. The
 * running-text scanner builds its pattern from the book data, so clock times,
 * ratios and page numbers are never mistaken for a reference.
 */

export interface Reference {
  book: BibleBook;
  chapter: number;
  startVerse: number | null;
  endVerse: number | null;
  /** Set only for a passage across chapters („49:33-50:2“). */
  endChapter?: number;
}

export interface Passage {
  /** Position in the scanned text. */
  index: number;
  /** The matched text, exactly as written. */
  text: string;
  reference: Reference;
}

/** The highest verse number in the Bible — Psalm 119 has 176. */
export const MAX_VERSE = 176;

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Lower case, NFC, umlauts spelled out, everything else stripped — so
 * „1. Könige“, „1koenige“ and „1KÖNIGE“ share one key. The NFC step matters:
 * on macOS an umlaut arrives precomposed or as letter plus combining mark.
 */
export function normalizeBookKey(raw: string): string {
  return raw.normalize('NFC').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '');
}

let lookup: Map<string, BibleBook> | null = null;

/** Exact lookup by name, short name or alias. The first book wins on a clash. */
export function findBook(raw: string): BibleBook | null {
  if (!lookup) {
    lookup = new Map();
    for (const book of BIBLE_BOOKS) {
      for (const label of [book.name, book.shortName, ...book.abbreviations]) {
        const key = normalizeBookKey(label);
        if (key && !lookup.has(key)) lookup.set(key, book);
      }
    }
  }
  const key = normalizeBookKey(raw);
  // A number alone names no book.
  return !key || /^\d+$/.test(key) ? null : lookup.get(key) ?? null;
}

/** Groups: 1 book, 2 chapter, 3 verse, 4+5 end chapter and verse across chapters, 6 end verse. */
const REFERENCE =
  /^\s*((?:\d\s*\.?\s*)?[^\d]+?)\s*(\d+)(?:\s*[:,.#]\s*(\d+)(?:\s*(?:[-–—\u2011]\s*(\d+)\s*:\s*(\d+)|(?:[-–—\u2011]|,)\s*(\d+)))?)?\s*$/;

/** „Judas 3-5“: a verse range in a one-chapter book, written without chapter. */
const SINGLE_CHAPTER_RANGE =
  /^\s*((?:\d\s*\.?\s*)?[^\d]+?)\s*(\d+)\s*(?:[-–—\u2011]|,)\s*(\d+)\s*$/;

function singleChapterRange(input: string): Reference | null {
  const match = SINGLE_CHAPTER_RANGE.exec(input);
  if (!match) return null;
  const book = findBook(match[1].trim());
  if (!book || book.chapters !== 1) return null;
  const startVerse = Number(match[2]);
  const readEnd = Number(match[3]);
  if (startVerse < 1 || startVerse > MAX_VERSE || readEnd > MAX_VERSE) return null;
  return { book, chapter: 1, startVerse, endVerse: readEnd < startVerse ? startVerse : readEnd };
}

/**
 * Reads one reference. `null` when nothing sensible comes out: unknown book,
 * chapter outside the book, impossible verse, empty text.
 */
export function parseReference(input: string): Reference | null {
  if (!input || !input.trim()) return null;
  const compact = input.replace(/\s+/g, ' ');
  const match = REFERENCE.exec(compact);
  if (!match) return singleChapterRange(compact);

  const bookText = match[1].trim();
  // „1. Mose -1:1“ must not silently turn into „1. Mose 1:1“.
  if (/[-–—\u2011+]$/.test(bookText)) return null;
  const book = findBook(bookText);
  if (!book) return null;

  const first = Number(match[2]);
  if (!Number.isInteger(first) || first < 1) return null;

  // „Judas 5“ is verse 5 of the only chapter.
  if (book.chapters === 1 && match[3] === undefined) {
    if (first > MAX_VERSE) return null;
    return { book, chapter: 1, startVerse: first, endVerse: first };
  }

  const chapter = first;
  if (chapter > book.chapters) return null;
  if (match[3] === undefined) return { book, chapter, startVerse: null, endVerse: null };

  const startVerse = Number(match[3]);
  if (startVerse < 1 || startVerse > MAX_VERSE) return null;

  if (match[4] !== undefined) {
    const endChapter = Number(match[4]);
    const endVerse = Number(match[5]);
    if (endVerse < 1 || endVerse > MAX_VERSE) return null;
    if (endChapter === chapter) return { book, chapter, startVerse, endVerse: Math.max(startVerse, endVerse) };
    // A reversed chapter is no typo one can guess the meaning of.
    if (endChapter < chapter || endChapter > book.chapters) return null;
    return { book, chapter, startVerse, endVerse, endChapter };
  }

  let endVerse = match[6] === undefined ? startVerse : Number(match[6]);
  if (endVerse > MAX_VERSE) return null;
  // Reversed verse ranges („49:15-14“) are typos, not a reason to fail.
  if (endVerse < startVerse) endVerse = startVerse;
  return { book, chapter, startVerse, endVerse };
}

/** Blank, tab, non-breaking space and the thin spaces typeset text uses. Never a line break. */
const GAP = '[ \\t\\u00a0\\u2009\\u202f]';
const DASH = '[-–—\\u2011]';

/**
 * One designation as a pattern. A book number may be written „1. Pet“,
 * „1.Pet“, „1 Pet“ or „1Pet“; the optional full stop and space are spelled out
 * here once instead of in every data row.
 */
function designationPattern(word: string): string {
  const numbered = /^([1-5])\.?\s*(\S.*)$/u.exec(word);
  if (!numbered) return escapeRegex(word);
  return `${numbered[1]}\\\\?\\.?${GAP}?${escapeRegex(numbered[2])}`;
}

/** Every designation, longest first, in both Unicode spellings of an umlaut. */
function alternation(books: readonly BibleBook[]): string {
  const labels = new Set<string>();
  for (const book of books) {
    for (const word of [book.name, book.shortName, ...book.abbreviations]) {
      labels.add(word.normalize('NFC'));
      labels.add(word.normalize('NFD'));
    }
  }
  return [...new Set([...labels].map(designationPattern))].sort((a, b) => b.length - a.length).join('|');
}

/**
 * Designations that are ordinary German words as well. „Termin Mi 5, 6 Uhr“ is
 * no Micah. Running text needs the colon for them, and a capital letter.
 */
const AMBIGUOUS = new Set(['am', 'da', 'hi', 'mi', 'na', 'ne', 'mal', 'ob', 'job']);

function isAmbiguous(designation: string): boolean {
  return AMBIGUOUS.has(designation.toLowerCase().replace(/[.\s]/g, ''));
}

const CLOCK_AHEAD = new RegExp(`^${GAP}*Uhr\\b`);

/**
 * Groups: 1 book, 2 its full stop, 3 chapter, 4 `:` or `,`, 5 verse, 6 range
 * end after a dash, 7 end verse across chapters („49:33-50:2“), 8 range end
 * after a comma.
 */
let plainPattern: RegExp | null = null;
function getPlainPattern(): RegExp {
  plainPattern ??= new RegExp(
    `(${alternation(BIBLE_BOOKS)})(\\.?)${GAP}*(\\d{1,3})${GAP}*([:,])${GAP}*(\\d{1,3})` +
    `(?:${GAP}*${DASH}${GAP}*(\\d{1,3})(?:${GAP}*:${GAP}*(\\d{1,3}))?|${GAP}*,${GAP}*(\\d{1,3}))?`,
    'gi');
  plainPattern.lastIndex = 0;
  return plainPattern;
}

const LEADING_NUMBER = new RegExp(`^[1-5]\\\\?\\.?${GAP}*`);
const RANGE_TAIL = new RegExp(`${GAP}*(?:${DASH}|,)${GAP}*\\d{1,3}$`);
const CROSS_CHAPTER_TAIL = new RegExp(`${GAP}*:${GAP}*\\d{1,3}$`);

function readPlainMatch(m: RegExpExecArray): { reference: Reference; text: string } | null {
  let matched = m[0];
  const rangeEnd = m[6] ?? m[8];
  if (m[7] !== undefined) {
    const across = parseReference(matched);
    if (across) return { reference: across, text: matched };
    matched = matched.replace(CROSS_CHAPTER_TAIL, '');
  }

  const whole = parseReference(matched);
  if (whole) {
    // Only neighbours form a range with a comma: „3:16, 17“ — not „3:16, 18“.
    if (rangeEnd !== undefined && /,\s*\d{1,3}$/.test(matched) &&
        whole.startVerse !== null && whole.endVerse !== whole.startVerse + 1) {
      const single = matched.replace(RANGE_TAIL, '');
      const reference = parseReference(single);
      return reference ? { reference, text: single } : null;
    }
    return { reference: whole, text: matched };
  }
  if (rangeEnd === undefined) return null;
  const single = matched.replace(RANGE_TAIL, '');
  const reference = parseReference(single);
  return reference ? { reference, text: single } : null;
}

/**
 * A book-less continuation right behind a reference: „; 38:17“, „, 38:17-19“.
 * Publications name the book once: „Jesaja 1:18; 38:17“. The colon is required.
 */
const CONTINUATION = new RegExp(
  `(${GAP}*[;,]${GAP}*)(\\d{1,3}${GAP}*:${GAP}*\\d{1,3})(?:${GAP}*${DASH}${GAP}*(\\d{1,3})(?:${GAP}*:${GAP}*\\d{1,3})?)?`,
  'y');

/** „:5“ directly behind a comma verse: that number was a chapter. */
const CHAPTER_COLON_AHEAD = new RegExp(`^${GAP}*:${GAP}*\\d`);

function readContinuations(text: string, from: number, book: BibleBook): { found: Passage[]; end: number } {
  const found: Passage[] = [];
  let position = from;
  for (;;) {
    CONTINUATION.lastIndex = position;
    const m = CONTINUATION.exec(text);
    if (!m) break;
    const withRange = m[0].slice(m[1].length);
    let matched = withRange;
    let reference = parseReference(`${book.name} ${withRange.replace(/\s+/g, '')}`);
    if (!reference && m[3] !== undefined) {
      matched = m[2];
      reference = parseReference(`${book.name} ${m[2].replace(/\s+/g, '')}`);
    }
    if (!reference || reference.book.number !== book.number) break;
    const index = m.index + m[1].length;
    found.push({ index, text: matched, reference });
    position = index + matched.length;
  }
  return { found, end: position };
}

/**
 * Verses listed with commas behind a passage: „Psalm 37:10, 12, 14“. Taken
 * while each number stands alone — not a chapter („, 19:5“), not the start of
 * a word („, 1Ti 2:5“) and not counting a noun („, 12 Punkte“).
 */
const LIST_HEAD = new RegExp(`^${GAP}*,${GAP}*(\\d{1,3})`);
const LIST_RANGE = new RegExp(`^${GAP}*${DASH}${GAP}*(\\d{1,3})`);
const NOUN_AHEAD = new RegExp(`^${GAP}+\\p{Lu}`, 'u');
const LETTER_AHEAD = new RegExp(`^${GAP}+\\p{L}`, 'u');
const MAL_AHEAD = new RegExp(`^${GAP}+mal\\b`, 'u');
const WORD_BEFORE = /[\p{L}\p{N}\p{M}_\]]/u;

function extendList(text: string, from: number): number {
  let end = from;
  for (;;) {
    const rest = text.slice(end, end + 40);
    const head = LIST_HEAD.exec(rest);
    if (!head) break;
    const first = Number(head[1]);
    let length = head[0].length;
    const range = LIST_RANGE.exec(rest.slice(length));
    if (range && Number(range[1]) > first && Number(range[1]) <= MAX_VERSE) length += range[0].length;
    const behind = rest.slice(length);
    if (first < 1 || first > MAX_VERSE || /^[\p{L}\d]/u.test(behind) ||
        CHAPTER_COLON_AHEAD.test(behind) || NOUN_AHEAD.test(behind) || CLOCK_AHEAD.test(behind)) break;
    end += length;
  }
  return end;
}

/** Highest verse of each one-chapter book (NWT): „Judas 30 Silberstücke“ is a sum. */
const SINGLE_CHAPTER_VERSES: Record<number, number> = { 31: 21, 57: 25, 63: 13, 64: 14, 65: 25 };

/** Is the designation a word or a name as well — „Ob“, „Judas“? */
function wordLike(designation: string, book: BibleBook): boolean {
  const bare = designation.replace(/[.\s\\]/g, '').toLowerCase();
  return AMBIGUOUS.has(bare) || bare === book.name.replace(/[.\s]/g, '').toLowerCase();
}

/** Groups: 1 book, 2 its full stop, 3 verse, 4 range end, 5 comma verse. */
let singlePattern: RegExp | null = null;
function getSinglePattern(): RegExp {
  singlePattern ??= new RegExp(
    `(${alternation(BIBLE_BOOKS.filter(book => book.chapters === 1))})(\\.?)${GAP}+(\\d{1,2})` +
    `(?:${GAP}*[-–—‑]${GAP}*(\\d{1,2})|${GAP}*,${GAP}*(\\d{1,2}))?(?![\\d‑-]|${GAP}*:)`,
    'gi');
  singlePattern.lastIndex = 0;
  return singlePattern;
}

/** „Jud 5“, „Phlm 10“, „2Joh 7“: a one-chapter book cited without its chapter. */
function findSingleChapter(text: string, found: readonly Passage[]): Passage[] {
  const spans = found.map(p => [p.index, p.index + p.text.length] as const).sort((a, b) => a[0] - b[0]);
  const result: Passage[] = [];
  const pattern = getSinglePattern();
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    const from = m.index;
    const matchLen = m[0].length;
    if (WORD_BEFORE.test(text[from - 1] ?? '')) { pattern.lastIndex = from + 1; continue; }
    if (spans.some(([a, b]) => a < from + matchLen && b > from)) continue;
    const designation = m[1];
    const book = parseReference(`${designation} 1:1`)?.book;
    if (!book || book.chapters !== 1) continue;
    if (/^ob$/i.test(designation) && designation !== 'Ob') continue;
    const last = SINGLE_CHAPTER_VERSES[book.number] ?? 0;
    const start = Number(m[3]);
    if (start < 1 || start > last) continue;

    let end = start;
    let matched = m[0];
    if (m[4] !== undefined && Number(m[4]) > start && Number(m[4]) <= last) end = Number(m[4]);
    else if (m[5] !== undefined && Number(m[5]) === start + 1) end = start + 1;
    else if (m[4] !== undefined || m[5] !== undefined) {
      matched = matched.replace(RANGE_TAIL, '');
    }
    const behind = text.slice(from + matched.length, from + matched.length + 40);
    if (wordLike(designation, book) && NOUN_AHEAD.test(behind)) continue;
    // „Ob 3 von ihnen“ at a sentence start opens a clause.
    const opensSentence = /(?:^|\n|[.!?:]\s*)$/.test(text.slice(Math.max(0, from - 3), from));
    if (/^ob$/i.test(designation) && opensSentence && LETTER_AHEAD.test(behind)) continue;
    if (wordLike(designation, book) && MAL_AHEAD.test(behind)) continue;
    result.push({ index: from, text: matched, reference: { book, chapter: 1, startVerse: start, endVerse: end } });
  }
  return result;
}

/**
 * Finds every scripture reference in running text, in reading order.
 *
 * A reference always sits on one line: spaces and tabs only, never a line
 * break — „- Jes 40:8“ followed by „- 12 Punkte“ must not become a range.
 */
export function findPassages(text: string): Passage[] {
  if (!text) return [];
  const found: Passage[] = [];
  const pattern = getPlainPattern();
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    if (WORD_BEFORE.test(text[m.index - 1] ?? '')) { pattern.lastIndex = m.index + 1; continue; }

    // Only with a colon: ambiguous words and any stop-abbreviation („Abs. 6, 7“,
    // „Ca. 1,5“, „nach Rom. 12,5 Stunden“) are no references with a comma.
    const ambiguous = isAmbiguous(m[1]);
    if (m[4] === ',' && (m[2] === '.' || ambiguous)) continue;
    // A colon rules out a list, not a clock: „am 9:15“, „Am 5:10 Uhr“. A book is capitalised.
    if (ambiguous && (m[1] === m[1].toLowerCase() ||
        CLOCK_AHEAD.test(text.slice(m.index + m[0].length, m.index + m[0].length + 8)))) continue;

    // „Jes 1:18, 19:5“: the „:5“ behind the comma number shows that 19 is a chapter.
    let reading: { reference: Reference; text: string } | null;
    if (m[8] !== undefined && CHAPTER_COLON_AHEAD.test(text.slice(m.index + m[0].length))) {
      const single = m[0].replace(RANGE_TAIL, '');
      const reference = parseReference(single);
      reading = reference ? { reference, text: single } : null;
    } else {
      reading = readPlainMatch(m);
    }
    if (!reading) {
      // A book number that makes no valid reference was a list number: in
      // „3. Joh 14:27“ the search goes on right behind the number.
      const number = LEADING_NUMBER.exec(m[1]);
      if (number) pattern.lastIndex = m.index + number[0].length;
      continue;
    }
    const { reference } = reading;
    if (reference.startVerse === null) continue;

    let end = m.index + reading.text.length;
    if (reference.endChapter === undefined) end = extendList(text, end);
    found.push({ index: m.index, text: text.slice(m.index, end), reference });

    let chain = readContinuations(text, end, reference.book);
    if (chain.found.length === 0 && end < m.index + m[0].length && /^\s*,/.test(text.slice(end, m.index + m[0].length))) {
      chain = readContinuations(text, m.index + m[0].length, reference.book);
    }
    found.push(...chain.found);
    if (chain.found.length > 0) pattern.lastIndex = Math.max(pattern.lastIndex, chain.end);
    // The dropped tail may begin the next reference: „Joh 3:16, 1Ti 2:5“.
    else if (end < m.index + m[0].length) pattern.lastIndex = end;
  }

  found.push(...findSingleChapter(text, found));
  return found.sort((a, b) => a.index - b.index);
}
