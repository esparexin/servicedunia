import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('🔍 Running Secret & Credential Scanning Audit...');

const SECRET_PATTERNS = [
  { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/ },
  { name: 'Anthropic API Key', regex: /sk-ant-[a-zA-Z0-9_-]{32,}/ },
  { name: 'OpenAI API Key', regex: /sk-[a-zA-Z0-9]{32,}/ },
  { name: 'Generic Private Key', regex: /-----BEGIN (?:RSA )?PRIVATE KEY-----/ },
  {
    name: 'AWS Access Key ID',
    regex: /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/,
  },
  { name: 'MongoDB URI with Credentials', regex: /mongodb(?:\+srv)?:\/\/[^/\s:@]+:[^/\s@]+@/ },
];

const IGNORED_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage']);
const IGNORED_FILES = new Set([
  'package-lock.json',
  'backend/package-lock.json',
  'frontend/package-lock.json',
  '.env.example',
  'backend/.env.example',
  'scripts/scan-secrets.mjs',
]);

const violations = [];

function scanFile(filePath) {
  const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
  if (IGNORED_FILES.has(relPath)) return;

  const content = fs.readFileSync(filePath, 'utf-8');
  for (const { name, regex } of SECRET_PATTERNS) {
    if (regex.test(content)) {
      violations.push({ file: relPath, secretType: name });
    }
  }
}

function walkDir(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        walkDir(path.join(dir, entry.name));
      }
    } else if (entry.isFile()) {
      if (/\.(ts|tsx|js|jsx|mjs|cjs|json|env|yml|yaml|md|sh)$/.test(entry.name)) {
        scanFile(path.join(dir, entry.name));
      }
    }
  }
}

walkDir(rootDir);

if (violations.length > 0) {
  console.error('\n❌ Security Alert: Secrets or Credentials Detected:');
  violations.forEach((v) => console.error(`  - [${v.secretType}] in ${v.file}`));
  process.exit(1);
} else {
  console.log('✅ Secret & Credential Scanning: Passed (0 active secrets detected)');
}
