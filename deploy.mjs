import { execFileSync } from 'node:child_process';
import { existsSync, watch } from 'node:fs';
import { mkdir, readFile, readdir, realpath, rename, writeFile, unlink } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { zipSync, unzipSync } from 'fflate';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const [action = 'deploy', ...args] = process.argv.slice(2);
const config = existsSync('deploy.local.json') ? JSON.parse(await readFile('deploy.local.json','utf8')) : {};
const files = ['manifest.json','main.js','styles.css'];
const flags = new Map();
for (let i = 0; i < args.length; i += 2) {
  const flag = args[i], value = args[i+1];
  if ((flag !== '--vault' && !(action === 'rollback' && flag === '--file')) ||
      flags.has(flag) || !value || value.startsWith('--')) throw Error('Ungültiger Parameter: ' + flag);
  flags.set(flag, value);
}
const name = flags.get('--vault') ?? config.vault ?? 'Notes';
if (!name || !['update','dev','rollback','deploy'].includes(action)) throw Error('Aktion oder Vault fehlt.');
const vault = await realpath(config.vaults?.[name] ?? join(homedir(), 'Documents', name));
const settings = await realpath(join(vault, '.obsidian'));
const plugins = join(settings, 'plugins');
const target = join(plugins,'stage-mode');
const id = createHash('sha256').update(vault).digest('hex').slice(0,10);
const releases = join('releases',id);
const reload = config.reload ?? action !== 'deploy';
const automatic = action === 'dev';
const cli = (...params) => execFileSync(config.cli || 'obsidian', ['vault='+name, ...params],
  {encoding:'utf8',timeout:15000}).trim();
const busy = () => {
  if (!reload && !automatic) return false;
  const result = cli('eval','code=JSON.stringify([app.vault.adapter.basePath,!!app.plugins.plugins["stage-mode"]?.stage,app.vault.configDir])');
  const [path, active, dir] = JSON.parse(result.replace(/^=>\s*/, ''));
  if (resolve(path) !== resolve(vault) || dir !== '.obsidian') throw Error('CLI und Ziel-Vault stimmen nicht überein.');
  return active;
};
const run = (...args) => execFileSync(process.execPath, args, {stdio:'inherit'});
async function readFiles(dir) {
  const values = {};
  for (const f of files) values[f] = await readFile(join(dir,f));
  return values;
}
function validate(values) {
  const manifest = JSON.parse(Buffer.from(values['manifest.json']).toString());
  if (manifest.id !== 'stage-mode' || typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(manifest.version) || files.some(f => !values[f]?.length)) throw Error('Ungültiges Stage-Mode-Paket.');
  return manifest.version;
}
async function install(values, written = []) {
  const tag = '.' + randomUUID();
  await mkdir(target,{recursive:true});
  try {
    for (const f of files) await writeFile(join(target,f+tag), values[f], {flag:'wx'});
    for (const f of [...files].reverse()) {
      await rename(join(target,f+tag),join(target,f));
      written.push(f);
    }
  } finally {
    for (const f of files) await unlink(join(target,f+tag)).catch(() => {});
  }
}
async function update() {
  if (busy()) return false;
  let next;
  if (action === 'rollback') {
    const list = (await readdir(releases)).filter(f => f.endsWith('.zip')).sort();
    const file = flags.get('--file') ?? list.at(-1);
    if (!file || !list.includes(file)) throw Error('Keine passende Sicherung vorhanden.');
    next = unzipSync(await readFile(join(releases, file)));
  } else {
    if (config.check !== false) run('node_modules/typescript/bin/tsc','--noEmit');
    if (config.test !== false) run('tests/pages.mjs');
    run('esbuild.config.mjs');
    next = await readFiles('.');
  }
  const version = validate(next);
  const existing = files.filter(f => existsSync(join(target,f)));
  if (existing.length && existing.length !== files.length) throw Error('Unvollständige Installation. Ziel zuerst prüfen: ' + target);
  const old = existing.length ? await readFiles(target) : null;
  const unchanged = old && files.every(f => old[f].equals(next[f]));
  if (unchanged && (automatic || !reload)) {
    console.log('Keine Änderungen im Paket.');
    return true;
  }
  if (busy()) return false;
  if (old && !unchanged) {
    const previous = validate(old);
    if (config.backup !== false) {
      await mkdir(releases,{recursive:true});
      const path = join(releases,new Date().toISOString().replace(/:/g,'-')+'-stage-mode-'+previous+'.zip');
      await writeFile(path, zipSync(old), {flag:'wx'});
      console.log('Sicherung:',path);
    }
  }
  const written = [];
  let attemptedReload = false;
  function reloadPlugin() {
    const result = cli('plugin:reload','id=stage-mode');
    if (!/Reloaded: stage-mode/i.test(result)) throw Error(result || 'Neuladen fehlgeschlagen.');
  }
  try {
    if (!unchanged) await install(next, written);
    if (reload) {
      if (busy()) throw Error('Vortrag gestartet. Neuladen abgebrochen.');
      attemptedReload = true;
      reloadPlugin();
    }
  } catch (error) {
    if (written.length && old) {
      await install(old);
      if (attemptedReload) {
        try {
          if (busy()) throw Error('Vortrag läuft.');
          reloadPlugin();
        } catch (recovery) {
          console.error('Dateien wiederhergestellt. Plugin bitte manuell neu laden.', recovery.message);
        }
      }
    } else {
      for (const f of written.reverse()) await unlink(join(target,f));
    }
    throw error;
  }
  console.log('Stage Mode',version,'→',target, reload ? '(neu geladen)' : '(manuell neu laden)');
  return true;
}
if (automatic) {
  let pending, running = false, dirty = false;
  function queue(delay = 450) {
    if (running) { dirty = true; return; }
    clearTimeout(pending);
    pending = setTimeout(async () => {
      running = true;
      let retry = false;
      try {
        if (!await update()) {
          console.log('Vortrag läuft. Update vorgemerkt.');
          retry = true;
        }
      } catch (error) { console.error(error.message); }
      finally {
        running = false;
        if (dirty || retry) queue(dirty ? 450 : 4000);
        dirty = false;
      }
    }, delay);
  }
  watch('src',{recursive:true}, () => queue());
  watch('.', (_,file) => { if (['styles.css','manifest.json','esbuild.config.mjs'].includes(file)) queue(); });
  console.log('Überwache Änderungen für', name, '· Strg+C beendet den Vorgang.');
  queue();
} else if (!await update()) {
  console.error('Bitte zuerst Stage Mode beenden. Keine Änderung installiert.');
  process.exitCode = 1;
}
