import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SUITES = ['domain.test.ts', 'data.test.ts', 'ui.test.tsx', 'samsung.test.ts', 'hc.test.ts', 'hooks.test.tsx'];
// React 19 prints this on every render; react-test-renderer still works.
const DEPRECATION = 'react-test-renderer is deprecated';

// Always from the current src/, so a bundle left over by mutate.mjs is never what runs.
execFileSync('node', ['build.mjs', ...SUITES], { cwd: HERE, stdio: 'inherit' });

const failed = [];
for (const suite of SUITES) {
  console.log(`\n== ${suite}`);
  const result = spawnSync('node', [suite.replace(/\.tsx?$/, '.cjs')], { cwd: HERE, encoding: 'utf8' });
  const output = `${result.stdout}${result.stderr}`
    .split('\n')
    .filter((line) => !line.includes(DEPRECATION))
    .join('\n');
  process.stdout.write(output);
  if (result.status !== 0) failed.push(suite);
}

if (failed.length > 0) {
  console.error(`\nCon fallas: ${failed.join(', ')}`);
  process.exit(1);
}
console.log(`\nLas ${SUITES.length} suites pasan.`);
