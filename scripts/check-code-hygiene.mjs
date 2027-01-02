import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

const IGNORED_DIRS = new Set(['node_modules', '.next', '.next-dev', 'dist', 'build', 'coverage', '.git', '.turbo']);
const SOURCE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);
const PEER_RUNTIME_DEPS = new Set(['react-dom']);

const isTestFile = (relPath) =>
  relPath.includes('/__tests__/') || /\.(?:test|spec)\.(?:ts|tsx|js|mjs|cjs)$/.test(relPath);

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

function walkFiles(rootDir, relDir, out = []) {
  const fullDir = relDir ? path.join(rootDir, relDir) : rootDir;
  if (!fs.existsSync(fullDir)) return out;
  for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        walkFiles(rootDir, relDir ? `${relDir}/${entry.name}` : entry.name, out);
      }
    } else if (entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name))) {
      out.push(relDir ? `${relDir}/${entry.name}` : entry.name);
    }
  }
  return out;
}

const DUPLICATE_ENUM_RE =
  /\b(?:const|export\s+const)\s+(ROLES|CONTENT_STATUS|ABOUT_STATUS|JOB_SHEET_STATUS|APPROVAL_STATUS|PAYMENT_METHODS|PAYMENT_TYPES|DEVICE_TYPES|FULFILLMENT_MODES|API_ENDPOINTS)\s*=\s*\{/;
const DIRECT_ZOD_RE = /(?:require\(\s*['"]zod['"]\s*\)|from\s+['"]zod['"])/;
const DB_CONNECT_RE = /(?:mongoose\.connect|mongoose\.createConnection|new\s+MongoClient)\s*\(/;
const HARDCODED_BIZ_RE =
  /(?:https:\/\/wa\.me\/|9876543210|\+91\s*98765\s*43210|9030787819|\+91[\s-]*90307\s*87819|support@servicedunia\.com)/;
const HARDCODED_SITE_URL_RE = /https?:\/\/(?:www\.)?servicedunia\.com\b/i;
const DUMMY_DATA_RE = /(?:lorem\s+ipsum|TODO_REPLACE|REPLACE_ME|CHANGEME|DUMMY_SECRET|fake-jwt-secret)/i;
const DESTRUCTIVE_SEED_RE = /\.(?:deleteMany|dropCollection|dropDatabase)\s*\(/;

function checkBackendRules(rootDir, violations) {
  const files = [
    ...(fs.existsSync(path.join(rootDir, 'backend/server.js')) ? ['backend/server.js'] : []),
    ...walkFiles(rootDir, 'backend/src'),
  ];

  for (const rel of files) {
    if (isTestFile(rel)) continue;
    const rawSrc = fs.readFileSync(path.join(rootDir, rel), 'utf-8');
    const src = stripComments(rawSrc);

    if (rel !== 'backend/src/config/db.js' && DB_CONNECT_RE.test(src)) {
      violations.push(`[duplicate-db] ${rel}: database connection must use backend/src/config/db.js`);
    }
    if (DIRECT_ZOD_RE.test(src)) {
      violations.push(`[duplicate-contract] ${rel}: import shared Zod schemas from @servicedunia/contracts`);
    }
    if (rel !== 'backend/src/constants/index.js' && DUPLICATE_ENUM_RE.test(src)) {
      violations.push(`[duplicate-contract] ${rel}: reuse canonical enums/endpoints from @servicedunia/contracts`);
    }
    if (!rel.startsWith('backend/src/scripts/') && HARDCODED_BIZ_RE.test(src)) {
      violations.push(`[hardcoded-business] ${rel}: reuse BUSINESS_SETTINGS from @servicedunia/contracts`);
    }
    if (!rel.startsWith('backend/src/scripts/') && HARDCODED_SITE_URL_RE.test(src)) {
      violations.push(`[hardcoded-site-url] ${rel}: reuse BUSINESS_SETTINGS.domain or canonical helpers from @servicedunia/contracts`);
    }
    if (
      (rel === 'backend/src/scripts/seedLaunchCatalogue.js' || rel.startsWith('backend/src/scripts/data/')) &&
      DESTRUCTIVE_SEED_RE.test(src)
    ) {
      violations.push(`[destructive-seed] ${rel}: destructive collection/delete calls prohibited in launch seed`);
    }
    if (DUMMY_DATA_RE.test(src)) {
      violations.push(`[dummy-data] ${rel}: placeholder/dummy production token detected`);
    }
  }
}

function checkFrontendRules(rootDir, violations) {
  const dirs = ['frontend/app', 'frontend/components', 'frontend/hooks', 'frontend/lib'];
  const rootFiles = ['frontend/proxy.ts', 'frontend/next.config.ts'].filter((rel) =>
    fs.existsSync(path.join(rootDir, rel)),
  );
  const files = [...rootFiles, ...dirs.flatMap((d) => walkFiles(rootDir, d))];

  for (const rel of files) {
    if (isTestFile(rel)) continue;
    const rawSrc = fs.readFileSync(path.join(rootDir, rel), 'utf-8');
    const src = stripComments(rawSrc);

    if (DIRECT_ZOD_RE.test(src)) {
      violations.push(`[duplicate-contract] ${rel}: import shared Zod schemas from @servicedunia/contracts`);
    }
    if (DUPLICATE_ENUM_RE.test(src)) {
      violations.push(`[duplicate-contract] ${rel}: reuse canonical enums/endpoints from @servicedunia/contracts`);
    }
    if (HARDCODED_BIZ_RE.test(src)) {
      violations.push(`[hardcoded-business] ${rel}: reuse BUSINESS_SETTINGS / buildWhatsAppUrl from @servicedunia/contracts`);
    }
    if (HARDCODED_SITE_URL_RE.test(src)) {
      violations.push(`[hardcoded-site-url] ${rel}: reuse BUSINESS_SETTINGS.domain or canonical helpers from @servicedunia/contracts`);
    }
    if (DUMMY_DATA_RE.test(src)) {
      violations.push(`[dummy-data] ${rel}: placeholder/dummy production token detected`);
    }
    if (!rel.startsWith('frontend/lib/')) {
      if (/['"`]\/api\/(?:admin|public)\//.test(src)) {
        violations.push(`[duplicate-endpoint] ${rel}: use API_ENDPOINTS via frontend/lib/* instead of raw /api/* paths`);
      }
      if ((rel.startsWith('frontend/components/') || rel.startsWith('frontend/hooks/')) && /\bfetch\s*\(/.test(src)) {
        violations.push(`[duplicate-api-client] ${rel}: use canonical API clients in frontend/lib/*`);
      }
      if (/\b(?:alert|confirm|prompt)\s*\(/.test(src)) {
        violations.push(`[ui-antipattern] ${rel}: avoid blocking browser alert/confirm/prompt dialogs`);
      }
      if (
        rel !== 'frontend/app/admin/login/page.tsx' &&
        rel !== 'frontend/hooks/useAdminAuth.ts' &&
        src.includes("localStorage.getItem('adminToken')")
      ) {
        violations.push(`[auth-ssot] ${rel}: use useAdminAuth() instead of raw adminToken localStorage reads`);
      }
    }
  }
}

function checkContractsRules(rootDir, violations) {
  const files = walkFiles(rootDir, 'packages/contracts/src');
  for (const rel of files) {
    if (isTestFile(rel)) continue;
    const rawSrc = fs.readFileSync(path.join(rootDir, rel), 'utf-8');
    const src = stripComments(rawSrc);
    if (DUMMY_DATA_RE.test(src)) {
      violations.push(`[dummy-data] ${rel}: placeholder/dummy token detected`);
    }
    if (rel !== 'packages/contracts/src/canonical-url.ts' && HARDCODED_SITE_URL_RE.test(src)) {
      violations.push(`[hardcoded-site-url] ${rel}: canonical site URL must live exclusively in packages/contracts/src/canonical-url.ts`);
    }
  }
}

function checkUnusedDependencies(rootDir, violations) {
  for (const ws of ['.', 'backend', 'frontend', 'packages/contracts']) {
    const pkgPath = path.join(rootDir, ws, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;
    let pkg;
    try {
      pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    } catch {
      violations.push(`[invalid-json] ${path.posix.join(ws, 'package.json')}: invalid JSON`);
      continue;
    }
    const deps = Object.keys(pkg.dependencies || {});
    if (deps.length === 0) continue;

    const files = walkFiles(rootDir, ws === '.' ? '' : ws);
    if (files.length === 0) continue;
    const combined = files.map((f) => fs.readFileSync(path.join(rootDir, f), 'utf-8')).join('\n');

    for (const dep of deps) {
      if (PEER_RUNTIME_DEPS.has(dep) && (deps.includes('react') || deps.includes('next'))) continue;
      if (!combined.includes(dep)) {
        const label = ws === '.' ? 'package.json' : `${ws}/package.json`;
        violations.push(`[unused-dependency] ${label}: "${dep}" is not referenced in workspace source files`);
      }
    }
  }
}

export function runCodeHygiene(rootDir = DEFAULT_ROOT) {
  const violations = [];
  checkBackendRules(rootDir, violations);
  checkFrontendRules(rootDir, violations);
  checkContractsRules(rootDir, violations);
  checkUnusedDependencies(rootDir, violations);
  return { violations };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const rootDir = process.env.CODE_HYGIENE_ROOT || DEFAULT_ROOT;
  const { violations } = runCodeHygiene(rootDir);
  if (violations.length > 0) {
    console.error(`❌ Code Hygiene & Architecture Audit failed (${violations.length} violation(s)):`);
    for (const v of violations) console.error(`  - ${v}`);
    process.exit(1);
  }
  console.log('✅ Code Hygiene & Architecture Audit passed (0 contract/DB/SSOT/dependency violations).');
}
