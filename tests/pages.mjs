import assert from 'node:assert/strict';
import { build } from 'esbuild';
const result = await build({entryPoints:['src/pages.ts'],write:false,format:'esm'});
const { sections, paginate, measure } = await import('data:text/javascript;base64,' +
  Buffer.from(result.outputFiles[0].contents).toString('base64'));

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
const visible = {getClientRects: () => [{}], matches: () => false, querySelector: () => null,
  getBoundingClientRect: () => ({top:120}), offsetHeight:20, textContent:'Text'};
const measured = measure([[hidden,visible],[hidden,{...visible}]]);
assert.deepEqual(measured.map(b => b.start), [true,true]);
assert.notEqual(measured[0].key, measured[1].key);
console.log('Page tests passed');

const items = [{top:0,height:60},{top:60,height:30,list:1},{top:90,height:30,list:1}];
assert.deepEqual(paginate(items,'auto',100).map(p=>p.length),[1,2]);
assert.deepEqual(paginate([{top:0,height:60},{top:60,height:20,keep:true},{top:80,height:30}],'hybrid',100).map(p=>p.length),[1,2]);
assert.equal(paginate([{top:0,height:10},h2],'auto',100,true).length,2);
const talk = await build({entryPoints:['src/talk.ts'],write:false,format:'esm'});
const {part, schedule, Ledger, time} = await import('data:text/javascript;base64,'+Buffer.from(talk.outputFiles[0].contents).toString('base64'));
const parts = ['Start (1,5 Min.)','Mitte (2 Minuten)','Ende (1 Min)'].map(part);
assert.equal(schedule(parts),270);
assert.deepEqual(parts.map(p=>p.start),[0,90,210]);
assert.equal(part('Punkt ohne Plan',0).title,'Punkt ohne Plan');
assert.equal(schedule([part('Ohne Zeit',0),...parts]),0);
assert.equal(parts[0].start,undefined);
assert.equal(time(-62,true),'−01:02');
const ledger = new Ledger();
ledger.move(1,1000);
ledger.move(2,4500);
ledger.move(0,6000);
assert.deepEqual(ledger.result(parts,8000,270).rows.map(r=>r.actual),[3,3.5,1.5]);
ledger.move(0,0);
assert.deepEqual(ledger.result(parts,2000,270).rows.map(r=>r.actual),[2,0,0]);
console.log('Talk tests passed');
