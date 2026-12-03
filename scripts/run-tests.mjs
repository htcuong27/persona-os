import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const testsDir = path.join(process.cwd(), 'tests');
const testFiles = fs.readdirSync(testsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.test.ts'))
  .map((entry) => entry.name)
  .sort();

if (testFiles.length === 0) {
  throw new Error('No *.test.ts files found in tests/');
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'persona-os-tests-'));
const esbuildBin = path.join(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'esbuild.cmd' : 'esbuild',
);

try {
  execFileSync(
    esbuildBin,
    [
      ...testFiles.map((file) => path.join(testsDir, file)),
      '--bundle',
      '--platform=node',
      '--format=esm',
      '--external:node:*',
      `--outdir=${tempDir}`,
      '--out-extension:.js=.mjs',
    ],
    { stdio: 'inherit' },
  );

  const bundledTests = testFiles.map((file) => path.join(tempDir, file.replace(/\.ts$/, '.mjs')));
  execFileSync(process.execPath, ['--test', ...bundledTests], { stdio: 'inherit' });
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
