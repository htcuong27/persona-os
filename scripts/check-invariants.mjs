import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const startMs = performance.now();

/** @type {string[]} */
const violations = [];

/**
 * Recursively collect files with matching extensions.
 * @param {string} dir
 * @param {string[]} exts
 * @returns {string[]}
 */
function walk(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  /** @type {string[]} */
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Convert absolute path to repo-relative POSIX path.
 * @param {string} filePath
 * @returns {string}
 */
function rel(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join('/');
}

/**
 * Report a violation with optional line number.
 * @param {string} filePath
 * @param {number | null} line
 * @param {string} rule
 * @param {string} detail
 */
function fail(filePath, line, rule, detail) {
  const loc = line ? `${rel(filePath)}:${line}` : rel(filePath);
  violations.push(`[${rule}] ${loc} — ${detail}`);
}

const tsFiles = [
  ...walk(SRC_DIR, ['.ts', '.tsx']),
  ...walk(path.join(ROOT, 'worker'), ['.ts']),
  ...walk(path.join(ROOT, 'functions'), ['.ts']),
];

const TS_SUPPRESS_RE = /@ts-(ignore|expect-error)\b/;
const EXPLICIT_ANY_RE = /(:\s*any\b|\bas\s+any\b|<any>|any\[\])/;
const DEXIE_IMPORT_RE = /^\s*import\b.*from\s+['"](?:dexie|.*\/db\/database)['"]/;
const MEDIA_DELETE_RE = /\bdb\.media\.(delete|bulkDelete)\s*\(/;
const EXPORT_SECRET_RE =
  /\b(db\.meta|apiKey|ApiKey|automationSecrets|falKey|replicateToken|webhookSigningSecret|inboundCallbackToken|customWebhookToken)\b/;

for (const file of tsFiles) {
  const relPath = rel(file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');

  let inBlockComment = false;

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const lineNo = i + 1;

    // 1. Disallow @ts-ignore / @ts-expect-error anywhere
    if (TS_SUPPRESS_RE.test(rawLine)) {
      fail(file, lineNo, 'no-ts-suppress', 'Không dùng @ts-ignore hoặc @ts-expect-error');
    }

    // Strip comments for code-only checks
    let codeLine = rawLine;
    if (inBlockComment) {
      const endIdx = codeLine.indexOf('*/');
      if (endIdx === -1) continue;
      codeLine = codeLine.slice(endIdx + 2);
      inBlockComment = false;
    }
    codeLine = codeLine.replace(/\/\*[\s\S]*?\*\//g, '');
    const startBlock = codeLine.indexOf('/*');
    if (startBlock !== -1) {
      codeLine = codeLine.slice(0, startBlock);
      inBlockComment = true;
    }
    const lineCommentIdx = codeLine.indexOf('//');
    if (lineCommentIdx !== -1) {
      codeLine = codeLine.slice(0, lineCommentIdx);
    }

    // 2. Disallow explicit `any`
    if (EXPLICIT_ANY_RE.test(codeLine)) {
      fail(file, lineNo, 'no-any', 'Cấm dùng kiểu `any` tường minh');
    }

    // 3. Disallow direct Dexie / db imports inside UI components
    if (relPath.startsWith('src/components/') && DEXIE_IMPORT_RE.test(codeLine)) {
      fail(file, lineNo, 'no-dexie-in-ui', 'Không import Dexie/db trực tiếp trong UI component');
    }

    // 4. Media deletion must go through deleteMediaIfUnreferenced in mediaService.ts
    if (relPath !== 'src/db/mediaService.ts' && MEDIA_DELETE_RE.test(codeLine)) {
      fail(
        file,
        lineNo,
        'safe-media-gc',
        'Không gọi db.media.delete/bulkDelete trực tiếp; phải dùng deleteMediaIfUnreferenced()',
      );
    }

    // 5. Prevent API key / db.meta leakage in JSON backup export/import
    if (relPath.startsWith('src/utils/exportImport/') && EXPORT_SECRET_RE.test(codeLine)) {
      fail(file, lineNo, 'no-secret-export', 'Không đọc db.meta hoặc API key trong exportImport');
    }
  }

  // 6. Every file calling URL.createObjectURL must also call URL.revokeObjectURL
  if (content.includes('URL.createObjectURL') && !content.includes('URL.revokeObjectURL')) {
    fail(file, null, 'revoke-object-url', 'Dùng URL.createObjectURL nhưng thiếu URL.revokeObjectURL');
  }

  // 8. Enforce max 500 lines per source file
  const lineCount = content.endsWith('\n') ? lines.length - 1 : lines.length;
  if (lineCount > 500) {
    fail(file, null, 'max-file-lines', `File có ${lineCount} dòng (vượt giới hạn 500 dòng/file)`);
  }
}

// 7. i18n domain file parity between src/i18n/vi/ and src/i18n/en/
const viDir = path.join(SRC_DIR, 'i18n', 'vi');
const enDir = path.join(SRC_DIR, 'i18n', 'en');
if (fs.existsSync(viDir) && fs.existsSync(enDir)) {
  const viFiles = new Set(fs.readdirSync(viDir).filter((f) => f.endsWith('.ts')));
  const enFiles = new Set(fs.readdirSync(enDir).filter((f) => f.endsWith('.ts')));

  for (const f of viFiles) {
    if (!enFiles.has(f)) {
      fail(path.join(viDir, f), null, 'i18n-parity', `Thiếu file tương ứng src/i18n/en/${f}`);
    }
  }
  for (const f of enFiles) {
    if (!viFiles.has(f)) {
      fail(path.join(enDir, f), null, 'i18n-parity', `Thiếu file tương ứng src/i18n/vi/${f}`);
    }
  }
}

const elapsedMs = Math.round(performance.now() - startMs);

if (violations.length > 0) {
  console.error(`FAIL: ${violations.length} invariant violation(s) (${elapsedMs}ms)`);
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log(`PASS: 8 invariants checked across ${tsFiles.length} files (${elapsedMs}ms)`);
