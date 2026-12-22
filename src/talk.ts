export type Part = { title: string; seconds: number; start?: number; page: number };
export type Result = { date: number; rows: { title: string; plan: number; actual: number }[]; total: number };

export function part(text: string, page: number): Part {
  const match = /\(\s*(\d+(?:[.,]\d+)?)\s*min(?:uten|ute)?\.?\s*\)\s*$/i.exec(text);
  const seconds = match ? Math.round(Number(match[1].replace(',', '.')) * 60) : 0;
  return { title: text.slice(0, match?.index).trim() || text, seconds: Number.isSafeInteger(seconds) ? seconds : 0, page };
}

export function schedule(parts: Part[]) {
  let start: number | undefined = 0;
  for (const p of parts) {
    p.start = start;
    if (start !== undefined && p.seconds) start += p.seconds;
    else start = undefined;
  }
  return start ?? 0;
}

export function time(seconds: number, signed = false) {
  const n = Math.round(Math.abs(seconds));
  const pad = (v: number) => String(v).padStart(2, '0');
  return (n && seconds < 0 ? '−' : n && signed ? '+' : '') + pad(Math.floor(n / 60)) + ':' + pad(n % 60);
}

// Only the stopwatch advances this ledger. Skips, pauses and revisits need no wall clock.
export class Ledger {
  spent: number[] = [];
  index = 0;
  entered = 0;
  private last = 0;

  move(index: number, elapsed: number) {
    if (elapsed < this.last) {
      this.spent = [];
      this.last = this.entered = 0;
    }
    this.spent[this.index] = (this.spent[this.index] ?? 0) + elapsed - this.last;
    if (index !== this.index) this.entered = elapsed;
    this.index = index;
    this.last = elapsed;
  }

  result(parts: Part[], elapsed: number, total: number): Result {
    this.move(this.index, elapsed);
    return { date: Date.now(), total, rows: parts.map((p, i) => ({
      title: p.title, plan: p.seconds, actual: (this.spent[i] ?? 0) / 1000
    })) };
  }
}
