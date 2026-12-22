import { Notice } from 'obsidian';
import { Result, time } from './talk';
import { button } from './preferences';

function validResult(value: unknown): value is Result {
  const result = value as Partial<Result> | null;
  return Number.isFinite(result?.date) && Number.isFinite(result?.total) &&
    Array.isArray(result?.rows) && result.rows.every(row =>
      typeof row?.title === 'string' && Number.isFinite(row.plan) && Number.isFinite(row.actual));
}

export function report(panel: HTMLElement, key: string, save: boolean, current: Result | undefined, close: () => void) {
  const win = panel.ownerDocument.defaultView!;
  panel.empty();
  const head = panel.createDiv('sm-report-head');
  head.createEl('h2', { text: current ? 'Auswertung' : 'Letzte Proben' });
  button(head, 'Schließen', close);
  let entries: Result[] = [];
  if (save) {
    try {
      const data = JSON.parse(win.localStorage.getItem(key) || '[]');
      if (Array.isArray(data)) entries = data.filter(validResult).slice(0, 3);
      if (current) {
        entries = [current, ...entries].slice(0, 3);
        win.localStorage.setItem(key, JSON.stringify(entries));
      }
    } catch { new Notice('Probenverlauf ist auf diesem Gerät nicht verfügbar.'); }
  }
  if (current && !entries.includes(current)) entries.unshift(current);
  if (!entries.length) panel.createEl('p', {text:'Noch keine gespeicherte Probe.'});
  for (const result of entries) {
    panel.createEl('h3', { text: new Date(result.date).toLocaleString('de-DE') });
    const table = panel.createEl('table');
    const header = table.createEl('thead').createEl('tr');
    for (const text of ['Abschnitt','Plan','Ist','±']) header.createEl('th', {text});
    const body = table.createEl('tbody');
    function row(title: string, plan: number, actual: number) {
      const tr = body.createEl('tr');
      for (const text of [title, plan ? time(plan) : '–', time(actual), plan ? time(actual-plan, true) : '–'])
        tr.createEl('td', {text});
    }
    for (const r of result.rows) row(r.title, r.plan, r.actual);
    row('Gesamt', result.total, result.rows.reduce((sum, r) => sum + r.actual, 0));
  }
  if (save && entries.length) {
    const clear = button(panel, 'Verlauf löschen', () => {
      if (clear.textContent !== 'Wirklich löschen?') { clear.textContent = 'Wirklich löschen?'; return; }
      try { win.localStorage.removeItem(key); close(); }
      catch { new Notice('Verlauf konnte nicht gelöscht werden.'); }
    });
  }
  panel.scrollTop = 0;
}
