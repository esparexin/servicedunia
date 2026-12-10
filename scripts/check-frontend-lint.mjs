import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const frontendDir = path.join(rootDir, 'frontend');
const baselinePath = path.join(rootDir, 'scripts', 'frontend-lint-baseline.json');

const baseline = fs.existsSync(baselinePath)
  ? JSON.parse(fs.readFileSync(baselinePath, 'utf-8'))
  : {};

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

const violations = [];
const stale = [];

for (const [relPath, count] of currentErrors.entries()) {
  const allowed = baseline[relPath];
  if (typeof allowed !== 'number') {
    violations.push(`${relPath}: ${count} unbaselined ESLint error(s)`);
  } else if (count > allowed) {
    violations.push(`${relPath}: ${count} > ${allowed} baselined ESLint error(s)`);
  }
}

for (const [relPath, allowed] of Object.entries(baseline)) {
  const actual = currentErrors.get(relPath) || 0;
  if (actual === 0) {
    stale.push(`${relPath}: 0 errors remaining (remove ${allowed} from baseline)`);
  }
}

if (violations.length > 0 || stale.length > 0) {
  console.error('❌ Frontend ESLint ratchet check failed:');
  for (const v of violations) console.error(`  - ${v}`);
  for (const s of stale) console.error(`  - [STALE] ${s}`);
  process.exit(1);
}

console.log(
  `✅ Frontend ESLint ratchet passed (${currentErrors.size} legacy files within baseline, 0 new errors).`,
);
