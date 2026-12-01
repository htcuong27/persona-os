import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'persona-os-tests-'));
const outFile = path.join(tempDir, 'system.test.mjs');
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
      path.join(process.cwd(), 'tests', 'system.test.ts'),
      '--bundle',
      '--platform=node',
      '--format=esm',
      '--external:node:*',
      `--outfile=${outFile}`,
    ],
    { stdio: 'inherit' },
  );

  execFileSync(process.execPath, ['--test', outFile], { stdio: 'inherit' });
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
