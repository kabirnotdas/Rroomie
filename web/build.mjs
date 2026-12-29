// Builds the web page into dist-web/. Run with: npm run build:web
import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { palettes } from '../src/theme/palettes.ts';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
await mkdir(here('../dist-web'), { recursive: true });
await build({
  entryPoints: [here('main.tsx')],
  outfile: here('../dist-web/app.js'),
  bundle: true,
  minify: true,
  jsx: 'automatic',
  target: 'es2020',
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
  mainFields: ['browser', 'module', 'main'],
  alias: {
    'react-native': 'react-native-web',
    'expo-router': here('router.tsx'),
    'react-native-svg': here('svg.ts'),
  },
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.EXPO_PUBLIC_SUPABASE_URL': JSON.stringify(process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''),
    'process.env.EXPO_PUBLIC_SUPABASE_KEY': JSON.stringify(process.env.EXPO_PUBLIC_SUPABASE_KEY ?? ''),
    'process.env.EXPO_PUBLIC_CAN_EMAIL': JSON.stringify(process.env.EXPO_PUBLIC_CAN_EMAIL ?? ''),
    __DEV__: 'false', global: 'window',
  },
});
// Puts the colours from src/theme/palettes.ts into the page.
const css = (name) =>
  `color-scheme:${name};${Object.entries(palettes[name]).map(([key, value]) => `--${key}:${value}`).join(';')}`;
const dim = 'filter:brightness(.84)'; // the drawings, in dark mode
const page = await readFile(here('index.html'), 'utf8');
await writeFile(
  here('../dist-web/index.html'),
  page.replace(
    '/* PALETTES */',
    `:root{${css('light')}}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${css('dark')}}:root:not([data-theme=light]) svg{${dim}}}
:root[data-theme=dark]{${css('dark')}}
:root[data-theme=dark] svg{${dim}}`,
  ),
);
await cp(here('share.png'), here('../dist-web/share.png'));
