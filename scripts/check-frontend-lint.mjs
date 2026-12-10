import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const frontendDir = path.join(rootDir, 'frontend');
const baselinePath = path.join(rootDir, 'scripts', 'frontend-lint-baseline.json');

if (!fs.existsSync(baselinePath)) {
  console.error(`❌ Missing required frontend lint zero-baseline lock file: ${baselinePath}`);
  process.exit(1);
}

let baseline;
try {
  baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8'));
} catch (err) {
  console.error(`❌ Malformed JSON in ${baselinePath}: ${err?.message || err}`);
  process.exit(1);
}

if (!baseline || typeof baseline !== 'object' || Array.isArray(baseline) || Object.keys(baseline).length > 0) {
  console.error('❌ Frontend ESLint Zero-Baseline Lock violated: scripts/frontend-lint-baseline.json must remain `{}`.');
  process.exit(1);
}

let rawJson = '';
try {
  rawJson = execFileSync('npx', ['eslint', '.', '--format', 'json'], {
    cwd: frontendDir,
    encoding: 'utf-8',
    maxBuffer: 10 * 1024 * 1024,
  });
} catch (err) {
  if (err && typeof err.stdout === 'string' && err.stdout.trim().startsWith('[')) {
    rawJson = err.stdout;
  } else {
    console.error('❌ Failed to run frontend ESLint:', err?.message || err);
    process.exit(1);
  }
}

const results = JSON.parse(rawJson);
const currentErrors = new Map();

for (const fileResult of results) {
  const relPath = path.relative(rootDir, fileResult.filePath).replace(/\\/g, '/');
  if (fileResult.errorCount > 0) {
    currentErrors.set(relPath, fileResult.errorCount);
  }
}

if (currentErrors.size > 0) {
  console.error('❌ Frontend ESLint Zero-Baseline Lock failed:');
  for (const [relPath, count] of currentErrors.entries()) {
    console.error(`  - ${relPath}: ${count} ESLint error(s)`);
  }
  process.exit(1);
}

console.log('✅ Frontend ESLint Zero-Baseline Lock passed (0 errors across all frontend files).');
