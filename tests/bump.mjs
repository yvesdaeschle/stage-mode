import { mkdtempSync, copyFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = mkdtempSync(join(tmpdir(), 'stage-bump-'));
try {
  for (const file of ['bump.mjs', 'manifest.json']) copyFileSync(file, join(root, file));
  const bump = arg => spawnSync(process.execPath, ['bump.mjs', ...(arg ? [arg] : [])], { cwd: root, encoding: 'utf8' });
  const version = () => JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')).version;
  const start = version();
  const [major, minor, patch] = start.split('.').map(Number);

  assert.notEqual(bump().status, 0);
  assert.notEqual(bump('nope').status, 0);
  assert.notEqual(bump(start).status, 0);
  assert.equal(version(), start);

  assert.equal(bump('patch').status, 0);
  assert.equal(version(), `${major}.${minor}.${patch + 1}`);
  assert.equal(bump('minor').status, 0);
  assert.equal(version(), `${major}.${minor + 1}.0`);
  assert.equal(bump('major').status, 0);
  assert.equal(version(), `${major + 1}.0.0`);
  assert.equal(bump('2.4.6').status, 0);
  assert.equal(version(), '2.4.6');

  console.log('Version bump tests passed');
} finally {
  rmSync(root, { recursive: true, force: true });
}
