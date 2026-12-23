import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const files = {};
for (const name of ['main.js','manifest.json','styles.css']) files['stage-mode/'+name] = await readFile(name);
const { id, version } = JSON.parse(files['stage-mode/manifest.json']);
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
if (id !== 'stage-mode' || version !== pkg.version || !/^\d+\.\d+\.\d+$/.test(version))
  throw Error('Plugin-ID oder Versionsnummer stimmt nicht mit dem Paket überein.');
await mkdir('releases', {recursive:true});
const target = 'releases/stage-mode-' + version + '.zip';
await writeFile(target,zipSync(files));
console.log(target);
