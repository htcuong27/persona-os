import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const dirs = ['types', 'vi', 'en'];
const filesByDir = new Map();

for (const dir of dirs) {
  const full = path.join(root, 'src', 'i18n', dir);
  if (!fs.existsSync(full)) {
    console.error(`Missing directory: src/i18n/${dir}`);
    process.exit(1);
  }
  const files = fs
    .readdirSync(full)
    .filter((f) => f.endsWith('.ts'))
    .sort();
  filesByDir.set(dir, files);
}

const baseline = filesByDir.get('types').join(',');
let failed = false;

for (const dir of ['vi', 'en']) {
  const current = filesByDir.get(dir).join(',');
  if (current !== baseline) {
    console.error(`Mismatch in src/i18n/${dir}:`);
    console.error(`  types: ${baseline}`);
    console.error(`  ${dir}:   ${current}`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}

console.log(`PASS: i18n parity verified across types/vi/en (${filesByDir.get('types').length} files each).`);
