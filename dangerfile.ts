import fs from 'node:fs';
import path from 'node:path';
import { danger, warn, fail, message } from 'danger';
import { evaluatePrGovernance } from './scripts/governance-pr-checks.cjs';

const PACKAGE_JSON_FILES = [
  'package.json',
  'frontend/package.json',
  'backend/package.json',
  'packages/contracts/package.json',
];
const BASELINE_FILES = ['scripts/line-budget-baseline.json', 'scripts/frontend-lint-baseline.json'];
const NON_LOCKFILE_PACKAGE_KEYS = new Set(['scripts']);
const SOURCE_FILE_RE = /\.(?:ts|tsx|js|jsx|mjs|cjs)$/;
const TIERED_SOURCE_RE = /^(?:frontend\/app\/.*\/(?:page|layout)\.tsx|frontend\/hooks\/|backend\/src\/(?:routes|controllers|handlers)\/)/;

async function inspectBaselineLock(changedFiles: string[]): Promise<{ baselineIncreased: boolean; baselineNonEmpty: boolean }> {
  let baselineIncreased = false;
  let baselineNonEmpty = false;

  for (const file of BASELINE_FILES) {
    if (!changedFiles.includes(file)) continue;
    const absPath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(absPath)) {
      baselineNonEmpty = true;
      continue;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(absPath, 'utf-8'));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length > 0) {
        baselineNonEmpty = true;
      }
    } catch {
      baselineNonEmpty = true;
    }

    const diff = await danger.git.JSONDiffForFile(file);
    if (diff && typeof diff === 'object') {
      const addedKeys = (diff as { added?: unknown }).added;
      if (Array.isArray(addedKeys) && addedKeys.length > 0) baselineIncreased = true;
      for (const [key, entry] of Object.entries(diff)) {
        if (key === 'added' || key === 'removed' || !entry || typeof entry !== 'object') continue;
        const record = entry as { before?: unknown; after?: unknown };
        if (typeof record.after === 'number' && (typeof record.before !== 'number' || record.after > record.before)) {
          baselineIncreased = true;
        }
      }
    }
  }
  return { baselineIncreased, baselineNonEmpty };
}

async function detectLockfileRelevantPackageChange(modifiedFiles: string[], createdFiles: string[]): Promise<boolean> {
  const changedPkgs = PACKAGE_JSON_FILES.filter((file) => modifiedFiles.includes(file) || createdFiles.includes(file));
  if (changedPkgs.length === 0) return false;
  for (const pkgPath of changedPkgs) {
    if (createdFiles.includes(pkgPath)) return true;
    const diff = await danger.git.JSONDiffForFile(pkgPath);
    if (!diff || typeof diff !== 'object') return true;
    const changedKeys = Object.keys(diff);
    if (changedKeys.length === 0 || changedKeys.some((key) => !NON_LOCKFILE_PACKAGE_KEYS.has(key))) return true;
  }
  return false;
}

async function detectBypassSignals(
  modifiedFiles: string[],
  createdFiles: string[],
  deletedFiles: string[],
): Promise<{ bypassFindings: string[]; bypassWarnings: string[] }> {
  const bypassFindings: string[] = [];
  const bypassWarnings: string[] = [];

  for (const file of [...modifiedFiles, ...createdFiles]) {
    if (!SOURCE_FILE_RE.test(file) || file.includes('.test.') || file.includes('/__tests__/')) continue;
    if (typeof danger.git.diffForFile !== 'function') continue;
    const diff = await danger.git.diffForFile(file);
    const addedLines = (diff?.added ?? '').split('\n');
    for (const line of addedLines) {
      const trimmed = line.replace(/^\+/, '').trim();
      if (!trimmed) continue;
      if (/(?:\/\/|\/\*)\s*eslint-disable(?:-next-line|-line)?\b/.test(trimmed) && !file.startsWith('scripts/')) {
        bypassFindings.push(`Disallowed \`eslint-disable\` added in \`${file}\`; fix the underlying lint issue.`);
        break;
      }
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
      if (!/https?:\/\//.test(trimmed) && !/\sd=/.test(trimmed) && trimmed.length > 260) {
        bypassFindings.push(`Potential line-budget compression (>260 char line) detected in \`${file}\`.`);
        break;
      }
    }
  }

  const deletedTiered = deletedFiles.filter((f) => TIERED_SOURCE_RE.test(f));
  if (deletedTiered.length > 0 && createdFiles.some((f) => SOURCE_FILE_RE.test(f) && !TIERED_SOURCE_RE.test(f))) {
    bypassWarnings.push('Tiered files were deleted while new files were created outside strict tiers; verify no line-budget tier bypass occurred.');
  }
  return { bypassFindings, bypassWarnings };
}

async function run(): Promise<void> {
  const modifiedFiles = danger.git.modified_files;
  const createdFiles = danger.git.created_files;
  const deletedFiles = danger.git.deleted_files ?? [];
  const changedFiles = [...modifiedFiles, ...createdFiles, ...deletedFiles];

  const [baselineLock, lockfileRelevantPackageChange, bypass] = await Promise.all([
    inspectBaselineLock(changedFiles),
    detectLockfileRelevantPackageChange(modifiedFiles, createdFiles),
    detectBypassSignals(modifiedFiles, createdFiles, deletedFiles),
  ]);

  const pr = danger.github?.pr;
  const reviewMetadataAvailable = Boolean(danger.github && Array.isArray(danger.github.reviews));
  const reviews = (danger.github?.reviews ?? []).map((review) => ({
    state: String(review.state ?? ''),
    commitId: String(review.commit_id ?? ''),
    userLogin: String(review.user?.login ?? ''),
    isBot: review.user?.type === 'Bot',
  }));

  const result = evaluatePrGovernance({
    pr: {
      title: pr?.title,
      body: pr?.body ?? '',
      additions: pr?.additions ?? 0,
      deletions: pr?.deletions ?? 0,
      userLogin: pr?.user?.login ?? '',
      headSha: pr?.head?.sha ?? danger.git.head ?? '',
    },
    git: {
      modifiedFiles,
      createdFiles,
      deletedFiles,
      ...baselineLock,
      lockfileRelevantPackageChange,
      ...bypass,
    },
    reviewMetadataAvailable,
    reviews,
  });

  for (const text of result.failures) fail(text);
  for (const text of result.warnings) warn(text);
  for (const text of result.messages) message(text);
}

void run();
