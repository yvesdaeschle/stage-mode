import assert from 'node:assert/strict';
import { build } from 'esbuild';
const result = await build({entryPoints:['src/pages.ts'],write:false,format:'esm'});
const { sections, paginate, measure } = await import('data:text/javascript;base64,' +
  Buffer.from(result.outputFiles[0].contents).toString('base64'));
const inputsResult = await build({entryPoints:['src/inputs.ts'],write:false,format:'esm'});
const { noteDefs, normalizeNoteValue, replaceNoteBody } = await import('data:text/javascript;base64,' +
  Buffer.from(inputsResult.outputFiles[0].contents).toString('base64'));
const prefsResult = await build({
  entryPoints: ['src/preferences.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  plugins: [{
    name: 'mock-obsidian',
    setup(b) {
      b.onResolve({ filter: /^obsidian$/ }, () => ({ path: 'obsidian', namespace: 'mock' }));
      b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({
        contents: 'export function getLanguage() { return "en"; }',
        loader: 'js',
      }));
    },
  }],
});
const { preferences } = await import('data:text/javascript;base64,' +
  Buffer.from(prefsResult.outputFiles[0].contents).toString('base64'));
const savedSize = size => preferences({
  innerWidth: 1000, localStorage: { getItem: () => JSON.stringify({ size }) }
}).size;
assert.equal(savedSize(10), 10);
assert.equal(savedSize(52), 52);
assert.equal(savedSize(8), 26);
assert.equal(savedSize(54), 26);
assert.equal(savedSize(11), 26);

for (const mode of ['hybrid', 'h2', 'auto', 'hr']) {
  assert.deepEqual(sections('\uFEFF---\r\nduration: 12\r\n---\r\nA\n<!-- page -->\nB', mode).map(s => s.trim()), ['A','B']);
  assert.equal(sections('~~~\n---\n<!-- page -->\n~~~', mode).length, 1);
}
assert.deepEqual(sections('---\n---\nA\n---\nB','hr').map(s=>s.trim()),['A','B']);
const blocks = [
  { top:0, height:70 }, { top:70, heading:3, height:20 },
  { top:90, height:30 }, { top:120, heading:2, height:20 },
  { top:140, height:130 }, { top:270, height:15 }, { top:285, start:true, height:20 }
];
const sizes = mode => paginate(blocks, mode, 100).map(p=>p.length);
assert.deepEqual(sizes('hr'), [6,1]);
assert.deepEqual(sizes('h2'), [3,3,1]);
assert.deepEqual(sizes('auto'), [1,2,2,1,1]);
assert.deepEqual(sizes('hybrid'), [1,2,2,1,1]);

const split = text => sections(text, 'hr').map(s => s.trim());
for (const literal of [
  'Text `<!-- page -->` danach',
  '```inline```',
  '    --- ',
  '     --- ',
  '\t---',
  '%% geheim\n---\n<!-- page -->\n%%',
  '~~~ts\n---\n~~~',
  '```ts\n<!-- page -->\n```'
]) {
  assert.deepEqual(split('A\n' + literal + '\n---\nB'), [('A\n' + literal).trim(), 'B']);
}
assert.deepEqual(split('A<!-- page -->B\n  ---\nC'), ['A','B','C']);
assert.deepEqual(split('A[^x]\n---\nB\n---\nC\n\n[^x]: Quelle\n    Teil 2'),
  ['A[^x]\n\n[^x]: Quelle\n    Teil 2', 'B', 'C\n\n[^x]: Quelle\n    Teil 2']);
const h1 = {top:0, height:20, heading:1};
const h2 = {top:20, height:20, heading:2};
const tall = {top:40, height:120};
assert.deepEqual(paginate([h1,h2,tall], 'hybrid', 100), [[h1,h2,tall]]);
assert.deepEqual(paginate([h2,tall], 'auto', 100), [[h2,tall]]);
const explicit = {...h2,start:true};
assert.deepEqual(paginate([h1,explicit,tall], 'hybrid', 100), [[h1],[explicit,tall]]);
const hidden = {getClientRects: () => []};
const visible = {getClientRects: () => [{}], matches: () => false, querySelector: () => null, closest: () => null,
  getBoundingClientRect: () => ({top:120}), offsetHeight:20, textContent:'Text'};
const measured = measure([[hidden,visible],[hidden,{...visible}]]);
assert.deepEqual(measured.map(b => b.start), [true,true]);
assert.notEqual(measured[0].key, measured[1].key);
const noteEl = {...visible, classList:{contains: name => name === 'sm-note'}};
assert.equal(measure([[noteEl]], true)[0].keep, false);
const cueEl = {...visible, querySelector: selector => selector === '.sm-cue,.sm-read' ? {textContent:'Text'} : null};
assert.equal(measure([[cueEl]], true)[0].keep, true);
assert.deepEqual(paginate([{top:0,height:60},{top:60,height:20},{top:80,height:30}], 'hybrid', 100).map(p=>p.length), [2,1]);
const sample = [
  '---', 'duration: 5', '---',
  '> [!notiz-Antworten] Fragen',
  '>',
  '> Bisher',
  '>',
  '> Zweite Zeile',
  '',
  'Text',
  '',
  '> [!notiz] Statisch',
  '>',
  'Fest',
  '',
  '```',
  '> [!notiz-geheim] Nein',
  '```',
  '',
  '%%',
  '> [!notiz-kommentar] Nein',
  '%%',
  '',
  '> [!notiz-ideen]+',
  '> Idee'
].join('\n');
assert.deepEqual(noteDefs(sample).map(d => [d.id, d.label, d.initial]),
  [['antworten', 'Fragen', 'Bisher\n\nZweite Zeile'], ['ideen', '', 'Idee']]);
assert.equal(normalizeNoteValue('\n\n a \n\n'), ' a ');
const replaced = replaceNoteBody(sample, 'ANTWORTEN', 'Neu\n\n> Zitat\n');
assert.equal(replaced, [
  '---', 'duration: 5', '---',
  '> [!notiz-Antworten] Fragen',
  '> Neu',
  '>',
  '> > Zitat',
  '',
  'Text',
  '',
  '> [!notiz] Statisch',
  '>',
  'Fest',
  '',
  '```',
  '> [!notiz-geheim] Nein',
  '```',
  '',
  '%%',
  '> [!notiz-kommentar] Nein',
  '%%',
  '',
  '> [!notiz-ideen]+',
  '> Idee'
].join('\n'));
assert.equal(noteDefs(replaced)[0].initial, 'Neu\n\n> Zitat');
assert.equal(replaceNoteBody(sample, 'fehlt', 'x'), null);
assert.ok(replaceNoteBody(sample, 'ideen', '').endsWith('> [!notiz-ideen]+'));
assert.deepEqual(noteDefs('> [!notiz-plan]- Geplant\n> Schritt').map(d => [d.id, d.label, d.initial]),
  [['plan', 'Geplant', 'Schritt']]);
assert.deepEqual(noteDefs('> [!notiz-alt+]\n> Alt').map(d => d.id), []);
const crlf = '> [!notiz-a] A\r\n> alt\r\n\r\nText';
assert.equal(noteDefs(crlf)[0].initial, 'alt');
assert.deepEqual(noteDefs('---\r\n> [!notiz-fm] Nein\r\n---\r\n> [!notiz-a] A\r\n> x').map(d => [d.id, d.initial]), [['a', 'x']]);
assert.deepEqual(noteDefs('---  \r\n> [!notiz-fm] Nein\r\n--- \t\r\n> [!notiz-a] A\r\n> x').map(d => [d.id, d.initial]), [['a', 'x']]);
assert.deepEqual(sections('---  \nkey: 1\n--- \nA\n---\nB', 'hr').map(s => s.trim()), ['A', 'B']);
assert.equal(replaceNoteBody(crlf, 'a', 'neu'), '> [!notiz-a] A\r\n> neu\r\n\r\nText');
const lastBox = 'Text\r\n\r\n> [!notiz-a] A';
assert.equal(replaceNoteBody(lastBox, 'a', 'neu\nzwei'), lastBox + '\r\n> neu\r\n> zwei');
assert.equal(replaceNoteBody(lastBox + '\r\n> alt', 'a', 'neu'), lastBox + '\r\n> neu');
assert.equal(replaceNoteBody(lastBox + '\r\n> alt', 'a', ''), lastBox);
assert.equal(replaceNoteBody(lastBox + '\r\n> alt\r\n', 'a', ''), lastBox + '\r\n');
assert.equal(sections('> [!notiz-a] A\n> Hallo\n> <!-- page -->\n> Welt', 'hybrid').length, 1);
assert.deepEqual(noteDefs('> [!notiz-übung] Übung\n> Text').map(d => [d.id, d.label, d.initial]), [['übung', 'Übung', 'Text']]);
assert.equal(replaceNoteBody('Kopf\r\nZeile\n> [!notiz-a] A\n> alt\n', 'a', 'neu\nzwei'),
  'Kopf\r\nZeile\n> [!notiz-a] A\n> neu\n> zwei\n');

const items = [{top:0,height:60},{top:60,height:30,list:1},{top:90,height:30,list:1}];
assert.deepEqual(paginate(items,'auto',100).map(p=>p.length),[1,2]);
assert.deepEqual(paginate([{top:0,height:60},{top:60,height:20,keep:true},{top:80,height:30}],'hybrid',100).map(p=>p.length),[1,2]);
assert.equal(paginate([{top:0,height:10},h2],'auto',100,true).length,2);
// Long lists split at overflow instead of pulling earlier items off a sparse page.
const longList = [
  {top:0,height:20,heading:2},
  {top:20,height:15,list:2},
  {top:35,height:15,list:2},
  {top:50,height:15,list:2},
  {top:65,height:25,list:2},
  {top:90,height:45,list:2},
  {top:135,height:45,list:2}
];
assert.deepEqual(paginate(longList,'hybrid',100).map(p=>p.length),[5,2]);
assert.deepEqual(paginate(longList,'auto',100).map(p=>p.length),[5,2]);
// A list directly under H2 whose items fit alone but exceed limit with H2 must split cleanly (no forced scroll).
const listUnderH2 = [
  {top:0,height:30,heading:2},
  {top:30,height:30,list:3},
  {top:60,height:30,list:3},
  {top:90,height:30,list:3}
];
assert.deepEqual(paginate(listUnderH2,'hybrid',100).map(p=>p.length),[3,1]);
// Short list with its H3 heading moves together when preceded by earlier content.
const headedShortList = [
  {top:0,height:60},
  {top:60,height:15,heading:3},
  {top:75,height:20,list:4},
  {top:95,height:20,list:4}
];
assert.deepEqual(paginate(headedShortList,'hybrid',100).map(p=>p.length),[1,3]);
// A cue directly under H2 must not pull H2 into an overflowing scrolling page.
assert.deepEqual(paginate([
  {top:0,height:30,heading:2},
  {top:30,height:20,keep:true},
  {top:50,height:70}
],'hybrid',100).map(p=>p.length),[2,1]);
// Mid-page H3 + cue stays together with following content rather than orphaning H3 + cue.
assert.deepEqual(paginate([
  {top:0,height:30},
  {top:30,height:30,heading:3},
  {top:60,height:15,keep:true},
  {top:75,height:65}
],'hybrid',100).map(p=>p.length),[1,3]);
// Consecutive cues stay together with their heading and following content (or stay on page under H2).
assert.deepEqual(paginate([
  {top:0,height:10},
  {top:10,height:30,heading:3},
  {top:40,height:15,keep:true},
  {top:55,height:15,keep:true},
  {top:70,height:50}
],'hybrid',100).map(p=>p.length),[1,4]);
assert.deepEqual(paginate([
  {top:0,height:20,heading:2},
  {top:20,height:15,keep:true},
  {top:35,height:15,keep:true},
  {top:50,height:60}
],'hybrid',100).map(p=>p.length),[3,1]);
// Heading directly after a leading H2 + cue run still carries with its own content.
assert.deepEqual(paginate([
  {top:0,height:20,heading:2},
  {top:20,height:20,keep:true},
  {top:40,height:20,heading:3},
  {top:60,height:60}
],'hybrid',100).map(p=>p.length),[2,2]);
// A cue immediately before a short list moves with the whole list.
assert.deepEqual(paginate([
  {top:0,height:50},
  {top:50,height:15,keep:true},
  {top:65,height:30,list:5},
  {top:95,height:30,list:5}
],'hybrid',100).map(p=>p.length),[1,3]);
// A cue immediately before a long list stays with the first items that fit.
assert.deepEqual(paginate([
  {top:0,height:60},
  {top:60,height:20,keep:true},
  {top:80,height:40,list:6},
  {top:120,height:40,list:6},
  {top:160,height:40,list:6}
],'hybrid',100).map(p=>p.length),[1,3,1]);

// Balance only automatic, sparse tails with eligible smart blocks.
function flow(parts, mode='hybrid') {
  let top=0;
  const input=parts.map(([height,props={paragraph:true}])=>{
    const block={top,height,...props};
    top+=height;
    return block;
  });
  const result=paginate(input,mode,100);
  assert.deepEqual(result.flat(),input);
  return result.map(p=>p.length);
}
const li={list:1}, h3={heading:3};
for(const mode of ['hybrid','auto']) {
  assert.deepEqual(flow([[55],[40],[15]],mode),[1,2]);
  assert.deepEqual(flow([[55],[40],[15,{paragraph:true,start:true}]],mode),[2,1]);
  assert.deepEqual(flow([[55],[40,{}],[15]],mode),[2,1]); // unrelated block, e.g. a note
  assert.deepEqual(flow([[55],[15,h3],[15],[35]],mode),[1,3]);
  assert.deepEqual(flow([[55],[15,h3],[15],[80]],mode),[3,1]);
  assert.deepEqual(flow(Array.from({length:6},()=>[20,li]),mode),[3,3]);
  assert.deepEqual(flow([[55],[20,li],[20,li],[15]],mode),[1,3]);
  assert.deepEqual(flow([[55],[40],[15]],'hr'),[3]);
  assert.deepEqual(flow([[55],[40],[15]],'h2'),[3]);
}
assert.deepEqual(flow([[55],[40],[15],[10,{heading:2}],[20]]),[1,2,2]);
assert.deepEqual(flow([[55],[40],[15],[10,{paragraph:true,start:true}]]),[1,2,1]);
console.log('Page tests passed');
