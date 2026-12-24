import { readFileSync, writeFileSync } from 'node:fs';

const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const manifestPath = 'manifest.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const current = manifest.version;
if (typeof current !== 'string' || !semver.test(current))
  throw Error('manifest.json has no valid semver version.');

const arg = process.argv[2];
let next;
if (arg && /^(patch|minor|major)$/.test(arg)) {
  const [major, minor, patch] = current.split('.').map(Number);
  next = arg === 'major' ? `${major + 1}.0.0`
    : arg === 'minor' ? `${major}.${minor + 1}.0`
    : `${major}.${minor}.${patch + 1}`;
} else if (arg && semver.test(arg)) {
  next = arg;
} else {
  throw Error('Usage: npm run bump -- <patch|minor|major|x.y.z>');
}
if (next === current) throw Error(`Version is already ${current}.`);

manifest.version = next;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Stage Mode ${current} → ${next}`);
console.log('Only manifest.json changed. Commit and push to main to publish the release automatically.');
