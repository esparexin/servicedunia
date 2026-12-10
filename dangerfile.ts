import { danger, warn, fail, message } from 'danger';
import { evaluatePrGovernance } from './scripts/governance-pr-checks.cjs';

const PACKAGE_JSON_FILES = [
  'package.json',
  'frontend/package.json',
  'backend/package.json',
  'packages/contracts/package.json',
];
const NON_LOCKFILE_PACKAGE_KEYS = new Set(['scripts']);

async function detectBaselineIncrease(modifiedFiles: string[]): Promise<boolean> {
  if (!modifiedFiles.includes('scripts/line-budget-baseline.json')) {
    return false;
  }
  const diff = await danger.git.JSONDiffForFile('scripts/line-budget-baseline.json');
  if (!diff || typeof diff !== 'object') {
    return false;
  }

  const addedKeys = (diff as { added?: unknown }).added;
  if (Array.isArray(addedKeys) && addedKeys.length > 0) {
    return true;
  }

  for (const [key, entry] of Object.entries(diff)) {
    if (key === 'added' || key === 'removed' || !entry || typeof entry !== 'object') {
      continue;
    }
    const record = entry as { before?: unknown; after?: unknown };
    if (
      typeof record.after === 'number' &&
      (typeof record.before !== 'number' || record.after > record.before)
    ) {
      return true;
    }
  }
  return false;
}

async function detectLockfileRelevantPackageChange(
  modifiedFiles: string[],
  createdFiles: string[],
): Promise<boolean> {
  const changedPkgs = PACKAGE_JSON_FILES.filter(
    (file) => modifiedFiles.includes(file) || createdFiles.includes(file),
  );
  if (changedPkgs.length === 0) return false;
  for (const pkgPath of changedPkgs) {
    if (createdFiles.includes(pkgPath)) return true;
    const diff = await danger.git.JSONDiffForFile(pkgPath);
    if (!diff || typeof diff !== 'object') return true;
    const changedKeys = Object.keys(diff);
    if (changedKeys.length === 0 || changedKeys.some((key) => !NON_LOCKFILE_PACKAGE_KEYS.has(key))) {
      return true;
    }
  }
  return false;
}

async function run(): Promise<void> {
  const modifiedFiles = danger.git.modified_files;
  const createdFiles = danger.git.created_files;
  const deletedFiles = danger.git.deleted_files ?? [];
  const [baselineIncreased, lockfileRelevantPackageChange] = await Promise.all([
    detectBaselineIncrease(modifiedFiles),
    detectLockfileRelevantPackageChange(modifiedFiles, createdFiles),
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
      baselineIncreased,
      lockfileRelevantPackageChange,
    },
    reviewMetadataAvailable,
    reviews,
  });

  for (const text of result.failures) {
    fail(text);
  }
  for (const text of result.warnings) {
    warn(text);
  }
  for (const text of result.messages) {
    message(text);
  }
}

void run();
