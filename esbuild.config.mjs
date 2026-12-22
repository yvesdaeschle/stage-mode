import { build } from 'esbuild';
await build({
  entryPoints: ['src/main.ts'],
  outfile: 'main.js',
  bundle: true,
  format: 'cjs',
  external: ['obsidian'],
  target: 'es2020'
});
