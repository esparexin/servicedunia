import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

const SECRET_PATTERNS = [
  { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/ },
  { name: 'Anthropic API Key', regex: /sk-ant-[a-zA-Z0-9_-]{32,}/ },
  { name: 'OpenAI API Key', regex: /sk-[a-zA-Z0-9]{32,}/ },
  { name: 'Generic Private Key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  {
    name: 'AWS Access Key ID',
    regex: /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/,
  },
  { name: 'MongoDB URI with Credentials', regex: /mongodb(?:\+srv)?:\/\/[^/\s:@]+:[^/\s@]+@/ },
];

const IGNORED_DIRS = new Set(['node_modules', '.git', '.next', '.next-dev', 'dist', 'build', 'coverage']);
const IGNORED_FILES = new Set([
  'package-lock.json',
  'backend/package-lock.json',
  'frontend/package-lock.json',
  '.env.example',
  'backend/.env.example',
  'scripts/scan-secrets.mjs',
]);

const SCANNABLE_EXT_RE = /\.(ts|tsx|js|jsx|mjs|cjs|json|env|yml|yaml|md|sh|conf|toml|txt|ini)$/i;

function isScannableFile(relPath) {
  if (IGNORED_FILES.has(relPath)) return false;
  const base = path.posix.basename(relPath);
  return SCANNABLE_EXT_RE.test(base) || base.startsWith('.env');
}

function listFilesViaGit(rootDir) {
  try {
    execFileSync('git', ['-C', rootDir, 'rev-parse', '--is-inside-work-tree'], { stdio: 'ignore' });
    const raw = execFileSync(
      'git',
      ['-C', rootDir, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      { encoding: 'buffer', maxBuffer: 10 * 1024 * 1024 },
    );
    return raw
      .toString('utf-8')
      .split('\0')
      .filter(Boolean)
      .map((rel) => rel.replace(/\\/g, '/'));
  } catch {
    return null;
  }
}

function listFilesViaWalk(rootDir, currentDir = rootDir, out = []) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        listFilesViaWalk(rootDir, full, out);
      }
    } else if (entry.isFile()) {
      out.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

export function scanSecrets(rootDir = DEFAULT_ROOT) {
  const candidates = listFilesViaGit(rootDir) ?? listFilesViaWalk(rootDir);
  const violations = [];

  for (const relPath of candidates) {
    if (!isScannableFile(relPath)) continue;
    const fullPath = path.join(rootDir, relPath);
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) continue;
    const content = fs.readFileSync(fullPath, 'utf-8');
    for (const { name, regex } of SECRET_PATTERNS) {
      if (regex.test(content)) {
        violations.push({ file: relPath, secretType: name });
      }
    }
  }

  return { scannedCount: candidates.length, violations };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const rootDir = process.env.SCAN_SECRETS_ROOT || DEFAULT_ROOT;
  console.log('🔍 Running Secret & Credential Scanning Audit (tracked & non-ignored files)...');
  const { violations } = scanSecrets(rootDir);
  if (violations.length > 0) {
    console.error('\n❌ Security Alert: Secrets or Credentials Detected:');
    violations.forEach((v) => console.error(`  - [${v.secretType}] in ${v.file}`));
    process.exit(1);
  }
  console.log('✅ Secret & Credential Scanning: Passed (0 active secrets detected)');
}
