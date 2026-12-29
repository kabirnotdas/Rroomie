// Builds the web page into dist-web/. Run with: npm run build:web
import { build } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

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
    __DEV__: 'false', global: 'window',
  },
});
await cp(here('index.html'), here('../dist-web/index.html'));
await cp(here('share.png'), here('../dist-web/share.png'));
