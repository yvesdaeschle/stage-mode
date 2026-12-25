import { defineConfig, globalIgnores } from 'eslint/config';
import obsidianmd from 'eslint-plugin-obsidianmd';

export default defineConfig([
  globalIgnores([
    'node_modules',
    'releases',
    'assets',
    'examples',
    'main.js',
    'esbuild.config.mjs',
    'bump.mjs',
    'deploy.mjs',
    'package-plugin.mjs',
    'tests/**',
    '.impeccable/**',
  ]),
  ...obsidianmd.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ['eslint.config.*'],
        },
      },
    },
  },
]);
