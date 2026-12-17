import { build } from 'esbuild';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Same real path for entries and stubs, so tests and screens share one copy of each stub.
const HERE = realpathSync(path.dirname(fileURLToPath(import.meta.url)));
const SRC = process.env.SRC_DIR ?? path.join(HERE, '..', 'src');
const stub = (file) => path.join(HERE, 'stubs', file);

const STUBS = {
  'react-native': stub('react-native.tsx'),
  '@expo/vector-icons': stub('expo.tsx'),
  'expo-image': stub('expo.tsx'),
  'react-native-safe-area-context': stub('expo.tsx'),
  'expo-router': stub('router.tsx'),
  'react-native-health-connect': stub('healthConnect.ts'),
  '@/presentation/viewmodels/useFoodHistory': stub('data.ts'),
  '@/presentation/viewmodels/useFoodLogs': stub('data.ts'),
  '@/presentation/viewmodels/useFoodPhoto': stub('data.ts'),
  '@/presentation/viewmodels/useToday': stub('data.ts'),
  '@/presentation/viewmodels/useCalorieBudget': stub('data.ts'),
  '@/presentation/viewmodels/useDailyHistory': stub('data.ts'),
  '@/presentation/viewmodels/useMeasurements': stub('data.ts'),
  '@/presentation/viewmodels/useCustomFoods': stub('data.ts'),
  '@/presentation/viewmodels/useHealthConnect': stub('data.ts'),
  '@/presentation/viewmodels/useStepsCheck': stub('data.ts'),
  '@/presentation/viewmodels/useCaloriesCheck': stub('data.ts'),
  '@/presentation/providers/AppDataProvider': stub('data.ts'),
  'expo-crypto': stub('crypto.ts'),
  expo: stub('expoCore.ts'),
};

/** Stubs a single entry needs over the shared ones. */
const ENTRY_STUBS = {
  'hooks.test.tsx': {
    '@/presentation/providers/AppDataProvider': stub('auto.ts'),
    '@/presentation/viewmodels/useProfile': stub('auto.ts'),
    // The real one: this suite tests it.
    '@/presentation/viewmodels/useHealthConnect': path.join(SRC, 'presentation/viewmodels/useHealthConnect.ts'),
  },
};

const stubsFor = (map) => ({
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /.*/ }, (args) => (map[args.path] ? { path: map[args.path] } : null));
  },
});

for (const entry of process.argv.slice(2)) {
  await build({
    entryPoints: [path.join(HERE, entry)],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    outfile: path.join(HERE, entry.replace(/\.tsx?$/, '.cjs')),
    alias: { '@': SRC },
    external: ['react', 'react/*', 'react-test-renderer'],
    plugins: [stubsFor({ ...STUBS, ...ENTRY_STUBS[entry] })],
    logLevel: 'warning',
  });
}
