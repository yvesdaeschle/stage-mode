import assert from 'node:assert/strict';
import { build } from 'esbuild';
const result = await build({entryPoints:['src/bibleRef.ts'],bundle:true,write:false,format:'esm'});
const { findPassages, parseReference } = await import('data:text/javascript;base64,' +
  Buffer.from(result.outputFiles[0].contents).toString('base64'));

const found = text => findPassages(text).map(p => p.text);
const key = text => findPassages(text).map(p => {
  const r = p.reference;
  return `${r.book.number}|${r.chapter}|${r.startVerse}|${r.endChapter ?? ''}|${r.endVerse}`;
});

// The formats the old matcher knew keep working.
assert.deepEqual(found('Lies Psalm 37:10, 11 und 5. Mose 6:5.'), ['Psalm 37:10, 11', '5. Mose 6:5']);
assert.deepEqual(found('Psalm 38:1-2 und Psalm 38:1–2'), ['Psalm 38:1-2', 'Psalm 38:1–2']);
assert.deepEqual(found('Psalm 37:10, 12, 14 zeigt es'), ['Psalm 37:10, 12, 14']);
assert.deepEqual(found('Joh 3:16, 18'), ['Joh 3:16, 18']);

// Abbreviations, separators, umlauts.
assert.deepEqual(found('Siehe Ps 37:10, 1Mo 49:33 und Mt 24:14.'), ['Ps 37:10', '1Mo 49:33', 'Mt 24:14']);
assert.deepEqual(found('Siehe 1. Mose 49,14 und Off 21:3, 4'), ['1. Mose 49,14', 'Off 21:3, 4']);
assert.deepEqual(found('1. Mose 49.14 und Ps 23.1–3.'), ['1. Mose 49.14', 'Ps 23.1–3']);
assert.deepEqual(key('Joh 3:16, 17'), ['43|3|16||17']);
assert.deepEqual(found('Röm 8:28 Matthaeus 24:14 Sprüche 3:5'), ['Röm 8:28', 'Matthaeus 24:14', 'Sprüche 3:5']);
assert.deepEqual(found('Mattha\u0308us 24:14'), ['Mattha\u0308us 24:14']);
assert.deepEqual(found('1. Mose 49:14 mit NBSP: 1.\u00a0Mose 49:14'), ['1. Mose 49:14', '1.\u00a0Mose 49:14']);

// Passages across chapters and continuations.
assert.deepEqual(found('Psalm 77:20-78:1 steht da'), ['Psalm 77:20-78:1']);
assert.deepEqual(key('1Mo 49:33-50:2'), ['1|49|33|50|2']);
assert.deepEqual(found('Jesaja 1:18; 38:17 und Jes 1:18, 19:5'), ['Jesaja 1:18', '38:17', 'Jes 1:18', '19:5']);
assert.deepEqual(found('Jud 5 und Judas 1:3 und 3. Joh 4'), ['Jud 5', 'Judas 1:3', '3. Joh 4']);

// False alarms stay out.
for (const quiet of [
  'Um 14:30 Uhr, Verhältnis 3:1, Seite 22:5.',
  'Termin Mi 5, 6 Uhr und mal 3, 5 so viel, es ist da 2, 3 Wochen her',
  'Am 5:10 Uhr und am 9:15',
  'Am 1.5.2025, Termin Mi 9.15 Uhr',
  'Ps 23:1600 und Joh 3:1001',
  'Psalm 999:1 und Psalm 151:1',
  'Das Buch 1. Mose erzählt viel. Matthäus schrieb.',
  'Ca. 1,5 Stunden, Abs. 6, 7, nach Rom. 12,5 Stunden',
  'Judas 30 Silberstücke',
  'Ob 3 Leute kommen',
  'Xmi 5:6 Dosea 3:4',
  'GrüßNa 1:2 WöMi 1:1 BüAm 5:1 Ma\u0308hDa 1:2',
]) assert.deepEqual(found(quiet), [], quiet);

// A match stays on its line.
assert.deepEqual(found('- Jes 40:8\n\n- 12 Punkte\n'), ['Jes 40:8']);
assert.deepEqual(found('Siehe Jes 40:8, 12 Punkte dazu.'), ['Jes 40:8']);
assert.deepEqual(found('Joh 3:16, 1Ti 2:5'), ['Joh 3:16', '1Ti 2:5']);
assert.deepEqual(found('Ps 23:1, 2Ti 1:7'), ['Ps 23:1', '2Ti 1:7']);
assert.deepEqual(found('Ps 23:1, 2. Timotheus 1:7'), ['Ps 23:1', '2. Timotheus 1:7']);
assert.deepEqual(found('Ps 23:1, 2, 3. Mose 4:3'), ['Ps 23:1, 2', '3. Mose 4:3']);
assert.deepEqual(found('Joh 3:16, 17 Punkte'), ['Joh 3:16']);
assert.deepEqual(found('Joh 3:16; 2:1500'), ['Joh 3:16']);
assert.deepEqual(found('Jud 1, 2Ti 1:7'), ['Jud 1', '2Ti 1:7']);
assert.deepEqual(found('3. Joh 14:27'), ['Joh 14:27']);

// Positions point into the original text.
const text = 'Lies  Ps 23:1 und 1Mo 1:1';
for (const p of findPassages(text)) assert.equal(text.slice(p.index, p.index + p.text.length), p.text);

// Validation.
assert.equal(parseReference('Psalm 999:1'), null);
assert.equal(parseReference('Psalm 119:177'), null);
assert.equal(parseReference('1. Mose -1:1'), null);
assert.equal(parseReference('Psalm 23').startVerse, null);
assert.equal(parseReference('Judas 5').startVerse, 5);
console.log('bible ok');
