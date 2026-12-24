import { existsSync, mkdtempSync, writeFileSync, readFileSync, mkdirSync, symlinkSync, cpSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
const root = mkdtempSync(join(tmpdir(),'stage-deploy-'));
const path = (...args) => join(root,...args);
const run = (...args) => spawnSync(process.execPath,['deploy.mjs',...args],{cwd:root,encoding:'utf8'});
const runWith = (env,...args) => spawnSync(process.execPath,['deploy.mjs',...args],
  {cwd:root,encoding:'utf8',env:{...process.env,...env}});
let watcher;
try {
  for (const f of ['deploy.mjs','esbuild.config.mjs','src','styles.css','tsconfig.json','tests','manifest.json'])
    cpSync(f,path(f),{recursive:true});
  symlinkSync(join(process.cwd(),'node_modules'),path('node_modules'),'junction');
  const vaults = {First:path('First'),Second:path('Second')};
  for (const dir of Object.values(vaults)) mkdirSync(join(dir,'.obsidian/plugins'),{recursive:true});
  const config = {vault:'First', vaults, reload:false};
  const save = () => writeFileSync(path('deploy.local.json'),JSON.stringify(config));
  save();
  const css = name => path(name,'.obsidian/plugins/stage-mode/styles.css');
  const read = name => readFileSync(css(name),'utf8');
  assert.equal(run('update').status,0);
  const old = read('First');
  const manifest = readFileSync(path('manifest.json'),'utf8');
  writeFileSync(path('manifest.json'),JSON.stringify({id:'stage-mode'}));
  assert.notEqual(run('update').status,0);
  assert.equal(readFileSync(path('First','.obsidian/plugins/stage-mode/manifest.json'),'utf8'),manifest);
  writeFileSync(path('manifest.json'),manifest);
  writeFileSync(path('styles.css'),'/* next */');
  assert.equal(run('deploy','--vault','Second').status,0);
  assert.equal(read('First'),old);
  assert.equal(read('Second'),'/* next */');
  assert.equal(run('update').status,0);
  assert.equal(read('First'),read('Second'));
  assert.equal(run('update').status,0);
  assert.notEqual(run('rollback','--file').status,0);
  assert.notEqual(run('update','--valt','Second').status,0);
  assert.equal(run('rollback').status,0);
  assert.equal(read('First'),old);
  assert.equal(readdirSync(path('releases')).length,1);
  writeFileSync(path('tests/pages.mjs'),'throw Error("broken")');
  assert.notEqual(run('update').status,0);
  assert.equal(read('First'),old);
  if (process.platform !== 'win32') {
    config.cli = path('fake-cli');
    Object.assign(config,{reload:true,check:false,test:false});
    save();
    writeFileSync(config.cli,`#!/bin/sh
if [ "$2" = eval ]; then
  if test -f busy; then active=true; else active=false; fi
  printf '=> ["%s",%s,".obsidian"]' "$(pwd -P)/First" "$active"
elif test -f fail; then echo 'failed'; else echo 'Reloaded: stage-mode'; fi
`,{mode:0o755});
    writeFileSync(path('fail'),'1');
    assert.notEqual(run('update').status,0);
    assert.equal(read('First'),old);
    const dir=path('First','.obsidian/plugins/stage-mode');
    rmSync(dir,{recursive:true});
    mkdirSync(dir);
    writeFileSync(join(dir,'data.json'),'{}');
    assert.notEqual(run('update').status,0);
    assert.deepEqual(readdirSync(dir),['data.json']);
    writeFileSync(css('First'),old);
    assert.notEqual(run('update').status,0);
    assert.equal(read('First'),old);
    rmSync(path('fail'));
    cpSync(path('Second','.obsidian/plugins/stage-mode'),dir,{recursive:true});
    writeFileSync(css('First'),old);
    writeFileSync(path('busy'),'1');
    assert.notEqual(run('update').status,0);
    watcher = spawn(process.execPath,['deploy.mjs','dev'],{cwd:root});
    await sleep(1100);
    assert.equal(read('First'),old);
    rmSync(path('busy'));
    for (let i=0;i<60 && read('First')===old;i++) await sleep(100);
    assert.equal(read('First'),'/* next */');
    writeFileSync(path('styles.css'),'/* watch */');
    for (let i=0;i<40 && read('First')!=='/* watch */';i++) await sleep(100);
    assert.equal(read('First'),'/* watch */');
    watcher.kill();
    watcher = undefined;
    await sleep(250);
    // A missing or stale Obsidian CLI must not block installation; reload through the Obsidian URI instead.
    const bin = path('bin');
    mkdirSync(bin);
    const opened = path('opened');
    const record = `#!/bin/sh\nprintf '%s' "$1" > '${opened}'\n`;
    for (const name of ['open','xdg-open'])
      writeFileSync(path('bin',name),record,{mode:0o755});
    const psRunning = path('bin/ps');
    writeFileSync(psRunning,'#!/bin/sh\necho /Applications/Obsidian.app/Contents/MacOS/Obsidian\n',{mode:0o755});
    const deadCli = path('dead-cli');
    writeFileSync(deadCli,`#!/bin/sh
echo 'The CLI is unable to find Obsidian. Please make sure Obsidian is running and try again.' >&2
exit 1
`,{mode:0o755});
    const env = {PATH:bin+':'+process.env.PATH};
    writeFileSync(path('styles.css'),'/* uri */');
    delete config.reload;
    config.cli = deadCli;
    save();
    const uriResult = runWith(env,'deploy','--vault','Second');
    assert.equal(uriResult.status,0,uriResult.stderr);
    assert.equal(read('Second'),'/* uri */');
    assert.equal(readFileSync(opened,'utf8'),'obsidian://stage-mode-reload?vault=Second');
    assert.match(uriResult.stderr,/Obsidian CLI unavailable/);
    // If Obsidian is not running, still install and tell the user to reload manually.
    rmSync(opened,{force:true});
    writeFileSync(psRunning,'#!/bin/sh\necho \n',{mode:0o755});
    writeFileSync(path('styles.css'),'/* manual */');
    const manualResult = runWith(env,'update');
    assert.equal(manualResult.status,0,manualResult.stderr);
    assert.equal(read('First'),'/* manual */');
    assert.equal(existsSync(opened),false);
    assert.match(manualResult.stdout,/reload manually/);
  }
  // A failed package must leave the previous installer and all backups intact.
  for (const f of ['package-plugin.mjs','package.json','package-lock.json']) cpSync(f,path(f));
  const pack = () => spawnSync(process.execPath,['package-plugin.mjs'],{cwd:root,encoding:'utf8'});
  const release = name => path('releases',name);
  const oldZip = 'stage-mode-1.0.0.zip';
  const keep = ['stage-mode-10.0.0.zip','archive.zip','stage-mode-1.0.0-backup.zip'];
  for (const name of [oldZip,...keep]) writeFileSync(release(name),'original');
  const backups = readdirSync(path('releases'),{recursive:true}).sort();
  writeFileSync(path('manifest.json'),manifest.replace(/"version":\s*"[^"]+"/,'"version": "invalid"'));
  assert.notEqual(pack().status,0);
  assert.deepEqual(readdirSync(path('releases'),{recursive:true}).sort(),backups);
  writeFileSync(path('manifest.json'),manifest);
  const result = pack();
  assert.equal(result.status,0,result.stderr);
  const current = 'stage-mode-'+JSON.parse(manifest).version+'.zip';
  assert.deepEqual(readdirSync(path('releases'),{recursive:true}).sort(),
    [...backups.filter(name=>name!==oldZip),current].sort());
  for (const name of keep) assert.equal(readFileSync(release(name),'utf8'),'original');
  console.log('Deployment and packaging tests passed');
} finally {
  watcher?.kill();
  rmSync(root,{recursive:true,force:true});
}
