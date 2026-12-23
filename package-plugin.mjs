import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const files = {};
for (const name of ['main.js','manifest.json','styles.css']) files['stage-mode/'+name] = await readFile(name);
const { id, version } = JSON.parse(files['stage-mode/manifest.json']);
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
if (id !== 'stage-mode' || version !== pkg.version || version !== lock.version ||
    version !== lock.packages?.['']?.version || !/^\d+\.\d+\.\d+$/.test(version))
  throw Error('Plugin-ID oder Versionsnummer stimmt nicht mit dem Paket überein.');
await mkdir('releases', {recursive:true});
const target = 'releases/stage-mode-' + version + '.zip';
const temp = target + '.' + process.pid + '.tmp';
try {
  await writeFile(temp, zipSync(files));
  await rename(temp, target);
} finally {
  await unlink(temp).catch(error => { if (error.code !== 'ENOENT') throw error; });
}
// Keep newer builds when packaging an older checkout. Never descend into vault backups.
for (const entry of await readdir('releases', {withFileTypes:true})) {
  const match = /^stage-mode-(\d+\.\d+\.\d+)\.zip$/.exec(entry.name);
  if (entry.isFile() && match && match[1].localeCompare(version, 'en', {numeric:true}) < 0)
    await unlink('releases/' + entry.name);
}
console.log(target);
