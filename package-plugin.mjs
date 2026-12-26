import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const compareSemver = (a, b) => {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
};

const files = {};
for (const name of ['main.js','manifest.json','styles.css']) files['stage-mode/'+name] = await readFile(name);
const { id, version } = JSON.parse(files['stage-mode/manifest.json']);
if (id !== 'stage-mode' || typeof version !== 'string' || !semver.test(version))
  throw Error('Invalid plugin ID or manifest version.');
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
  const match = /^stage-mode-((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))\.zip$/.exec(entry.name);
  if (entry.isFile() && match && compareSemver(match[1], version) < 0)
    await unlink('releases/' + entry.name);
}
console.log(target);
