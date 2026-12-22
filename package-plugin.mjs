import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const files = {};
for (const name of ['main.js','manifest.json','styles.css']) files['stage-mode/'+name] = await readFile(name);
const { version } = JSON.parse(files['stage-mode/manifest.json']);
await mkdir('releases', {recursive:true});
const target = 'releases/stage-mode-' + version + '.zip';
await writeFile(target,zipSync(files));
console.log(target);
