export interface NoteDef {
  id: string;
  label: string;
  initial: string;
  header: number;
  bodyStart: number;
  bodyEnd: number;
}

const headerPattern = /^ {0,3}>\s*\[!notiz-([\p{L}\p{N}_-]+)\]([+-]?)\s*(.*?)\s*$/u;
const bodyPattern = /^ {0,3}> ?(.*)$/;
const fencePattern = /^ {0,3}(`{3,}|~{3,})(.*)$/;

export function normalizeNoteValue(value: string): string {
  const lines = value.split(/\r?\n/);
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start].trim()) start++;
  while (end > start && !lines[end - 1].trim()) end--;
  return lines.slice(start, end).join('\n');
}

function frontmatterEnd(lines: string[]): number {
  if (!/^\uFEFF?---[ \t]*\r?$/.test(lines[0] ?? '')) return 0;
  for (let i = 1; i < lines.length; i++)
    if (/^---[ \t]*\r?$/.test(lines[i])) return i + 1;
  return 0;
}

function scanComments(line: string, comment: boolean): boolean {
  const tokens = /\\.|`+|%%/g;
  for (let match; (match = tokens.exec(line));) {
    if (match[0] === '%%') comment = !comment;
    else if (!comment && match[0].startsWith('`')) {
      const runs = /`+/g;
      runs.lastIndex = tokens.lastIndex;
      for (let end; (end = runs.exec(line));) {
        if (end[0] === match[0]) { tokens.lastIndex = runs.lastIndex; break; }
      }
    }
  }
  return comment;
}

/** Find editable `[!notiz-<id>]` callouts. Plain `[!notiz]` stays a static callout. */
export function noteDefs(markdown: string): NoteDef[] {
  const lines = markdown.split('\n');
  const defs: NoteDef[] = [];
  let fence = '';
  let comment = false;
  for (let i = frontmatterEnd(lines); i < lines.length; i++) {
    const line = lines[i].replace(/\r$/, '');
    const marker = fencePattern.exec(line);
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = '';
      continue;
    }
    if (comment) {
      comment = scanComments(line, comment);
      continue;
    }
    if (marker && (marker[1][0] === '~' || !marker[2].includes('`'))) {
      fence = marker[1];
      continue;
    }
    if (/^(?: {4}|\t)/.test(line)) continue;
    const header = headerPattern.exec(line);
    if (header) {
      const body: string[] = [];
      let end = i + 1;
      while (end < lines.length) {
        const match = bodyPattern.exec(lines[end].replace(/\r$/, ''));
        if (!match) break;
        body.push(match[1]);
        end++;
      }
      defs.push({
        id: header[1].toLowerCase(),
        label: header[3],
        initial: normalizeNoteValue(body.join('\n')),
        header: i, bodyStart: i + 1, bodyEnd: end
      });
      i = end - 1;
      continue;
    }
    comment = scanComments(line, comment);
  }
  return defs;
}

/** Replace only the body lines of the first box with `id`. Returns null if absent. */
export function replaceNoteBody(markdown: string, id: string, value: string): string | null {
  const def = noteDefs(markdown).find(item => item.id === id.toLowerCase());
  if (!def) return null;
  return writeNoteBody(markdown, def, value);
}

/** The definition must come from this same Markdown snapshot. */
export function writeNoteBody(markdown: string, def: NoteDef, value: string): string {
  const lines = markdown.split('\n');
  // A header at EOF has no separator of its own. Inherit the preceding one.
  const sample = def.bodyStart < lines.length ? def.header : def.header - 1;
  const eol = lines[sample]?.endsWith('\r') ? '\r\n' : '\n';
  const header = lines.slice(0, def.bodyStart).join('\n').replace(/\r$/, '');
  const normalized = normalizeNoteValue(value);
  const body = normalized ? eol + normalized.split('\n').map(line => line ? `> ${line}` : '>').join(eol) : '';
  const tail = def.bodyEnd < lines.length ? eol + lines.slice(def.bodyEnd).join('\n') : '';
  return header + body + tail;
}
