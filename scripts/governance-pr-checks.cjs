'use strict';

const {
  VALID_CLASSIFICATIONS,
  VALID_IMPACTS,
  validatePrDeclarations,
} = require('./governance-pr-declarations.cjs');

const AUTHORIZED_OWNER_LOGINS = ['esparexin'];
const SOLE_REPO_OWNER_LOGINS = ['esparexin'];

const PROTECTED_GOVERNANCE_MATCHERS = [
  /^AGENTS\.md$/,
  /^ARCHITECTURE\.md$/,
  /^REQUIREMENTS\.md$/,
  /^\.github\//,
  /^dangerfile\.ts$/,
  /^scripts\/check-.*\.sh$/,
  /^scripts\/hygiene-audit\.sh$/,
  /^scripts\/scan-secrets\.mjs$/,
  /^scripts\/governance-pr-.*\.cjs$/,
  /^scripts\/line-budget-baseline\.json$/,
  /^package\.json$/,
  /^package-lock\.json$/,
  /^(?:frontend|backend)\/package\.json$/,
  /^(?:frontend|backend)\/package-lock\.json$/,
];

const PROTECTED_BUSINESS_MATCHERS = [
  /^backend\/server\.js$/,
  /^backend\/src\/app\.js$/,
  /^backend\/src\/(?:config|constants|controllers|middlewares|models|routes|services|utils|validations)\//,
  /^frontend\/(?:app|components|hooks|lib)\//,
];

const CRITICAL_NON_DELETABLE_GOVERNANCE = [
  /^AGENTS\.md$/,
  /^ARCHITECTURE\.md$/,
  /^REQUIREMENTS\.md$/,
  /^dangerfile\.ts$/,
  /^scripts\/governance-pr-.*\.cjs$/,
  /^scripts\/check-line-budget\.sh$/,
  /^scripts\/hygiene-audit\.sh$/,
  /^scripts\/scan-secrets\.mjs$/,
  /^\.github\/CODEOWNERS$/,
  /^\.github\/PULL_REQUEST_TEMPLATE\.md$/,
];

const matchesAny = (filePath, matchers) => matchers.some((rx) => rx.test(filePath));
const isTestFile = (filePath) =>
  filePath.includes('.test.') || filePath.includes('.spec.') || filePath.includes('/__tests__/');

function collapseReviewerStates(reviews) {
  const byReviewer = new Map();
  for (const review of reviews) {
    const login = String(review && review.userLogin ? review.userLogin : '').trim();
    const state = String(review && review.state ? review.state : '').trim().toUpperCase();
    if (!login || (state !== 'APPROVED' && state !== 'CHANGES_REQUESTED' && state !== 'DISMISSED')) {
      continue;
    }
    byReviewer.set(login, {
      userLogin: login,
      state,
      commitId: String(review.commitId || '').trim(),
      isBot: Boolean(review.isBot),
    });
  }
  return [...byReviewer.values()];
}

function evaluateReviews({
  prAuthor,
  headSha,
  reviewMetadataAvailable,
  reviews,
  authorizedReviewers,
  soleOwnerLogins,
  requiresReview,
  cleanBody,
  failures,
  messages,
}) {
  const latestByReviewer = collapseReviewerStates(reviews);
  const authorizedSet = new Set(authorizedReviewers);
  const soleOwnerSet = new Set(soleOwnerLogins);

  const selfApprovals = latestByReviewer.filter(
    (r) => r.state === 'APPROVED' && prAuthor && r.userLogin === prAuthor,
  );
  if (selfApprovals.length > 0) {
    failures.push('Self-approval by PR author is not valid owner approval.');
  }

  const activeChangesRequested = latestByReviewer.filter((r) => r.state === 'CHANGES_REQUESTED');
  if (activeChangesRequested.length > 0) {
    failures.push(
      `Active \`CHANGES_REQUESTED\` review blocks merge (${activeChangesRequested.map((r) => r.userLogin).join(', ')}).`,
    );
  }

  const unauthorizedApprovals = latestByReviewer.filter(
    (r) => r.state === 'APPROVED' && !r.isBot && (!prAuthor || r.userLogin !== prAuthor) && !authorizedSet.has(r.userLogin),
  );
  if (unauthorizedApprovals.length > 0) {
    failures.push(
      `Approval from non-authorized reviewer (${unauthorizedApprovals.map((r) => r.userLogin).join(', ')}) does not constitute owner approval.`,
    );
  }

  const validApprovals = latestByReviewer.filter(
    (r) =>
      r.state === 'APPROVED' &&
      !r.isBot &&
      authorizedSet.has(r.userLogin) &&
      (!prAuthor || r.userLogin !== prAuthor) &&
      (!headSha || !r.commitId || r.commitId === headSha),
  );

  const staleApprovals = latestByReviewer.filter(
    (r) =>
      r.state === 'APPROVED' &&
      !r.isBot &&
      authorizedSet.has(r.userLogin) &&
      headSha &&
      r.commitId &&
      r.commitId !== headSha,
  );

  if (staleApprovals.length > 0) {
    failures.push('Stale approval detected: PR has new commits after the latest owner approval. Re-approval on current HEAD is required.');
  }

  if (requiresReview && validApprovals.length === 0) {
    if (!reviewMetadataAvailable || !prAuthor) {
      failures.push('Incomplete GitHub PR/review metadata: cannot verify authorized owner approval.');
    } else if (soleOwnerSet.has(prAuthor)) {
      messages.push(`Single-maintainer mode (\`${prAuthor}\`): self-approval is not required; all CI, DangerJS, and acceptance gates remain enforced.`);
    } else {
      failures.push(`Authorized owner approval from ${authorizedReviewers.join(', ')} is required before merge.`);
    }
  }

  const checkedBoxClaimsOwner = /^\s*-\s*\[[xX]\]\s*.*(?:owner|approved|merge\s+authorized)/im.test(cleanBody);
  if (checkedBoxClaimsOwner && validApprovals.length === 0) {
    failures.push('PR body asserts owner approval without trusted GitHub `APPROVED` review metadata.');
  }

  return { validApprovals, staleApprovals };
}

function checkLockfileSync(modifiedFiles, createdFiles, failures, lockfileRelevantPackageChange) {
  const all = new Set([...modifiedFiles, ...createdFiles]);
  const touchedPkg = ['package.json', 'frontend/package.json', 'backend/package.json', 'packages/contracts/package.json'].some((p) =>
    all.has(p),
  );
  const requiresLockSync =
    lockfileRelevantPackageChange !== undefined ? Boolean(lockfileRelevantPackageChange) : touchedPkg;
  if (touchedPkg && requiresLockSync && !all.has('package-lock.json')) {
    failures.push('Workspace `package.json` changed without updating root `package-lock.json`.');
  }
}

function evaluatePrGovernance(ctx) {
  const failures = [];
  const warnings = [];
  const messages = [];
  const pr = ctx.pr || {};
  const git = ctx.git || {};
  const reviewMetadataAvailable = ctx.reviewMetadataAvailable !== false && Array.isArray(ctx.reviews);
  const reviews = Array.isArray(ctx.reviews) ? ctx.reviews : [];

  const modifiedFiles = Array.isArray(git.modifiedFiles) ? git.modifiedFiles : [];
  const createdFiles = Array.isArray(git.createdFiles) ? git.createdFiles : [];
  const deletedFiles = Array.isArray(git.deletedFiles) ? git.deletedFiles : [];
  const allChangedFiles = [...modifiedFiles, ...createdFiles, ...deletedFiles];
  const nonDeletedChangedFiles = [...modifiedFiles, ...createdFiles];

  if (Number(pr.additions || 0) + Number(pr.deletions || 0) > 600) {
    warnings.push(`PR size warning: ${Number(pr.additions || 0) + Number(pr.deletions || 0)} lines changed (prefer small single-category PRs).`);
  }

  checkLockfileSync(modifiedFiles, createdFiles, failures, git.lockfileRelevantPackageChange);

  if (allChangedFiles.includes('scripts/line-budget-baseline.json')) {
    if (git.baselineIncreased) {
      failures.push('`scripts/line-budget-baseline.json` added new entries or increased line budgets. Ratchet allows decreases only.');
    } else {
      messages.push('Line-budget baseline was modified. Verify that baseline counts only decreased.');
    }
  }

  for (const delFile of deletedFiles) {
    if (matchesAny(delFile, CRITICAL_NON_DELETABLE_GOVERNANCE)) {
      failures.push(`Unauthorized deletion of protected governance file: \`${delFile}\`.`);
    }
  }

  const { cleanBody, impact, matchedClasses } = validatePrDeclarations(String(pr.body || ''), failures);
  const touchesProtectedGovernance = allChangedFiles.some((f) => matchesAny(f, PROTECTED_GOVERNANCE_MATCHERS));
  const touchesProtectedBusiness = allChangedFiles.some((f) => !isTestFile(f) && matchesAny(f, PROTECTED_BUSINESS_MATCHERS));
  const hasTestChanges = nonDeletedChangedFiles.some((f) => isTestFile(f));

  if (touchesProtectedBusiness && !hasTestChanges) {
    failures.push('Protected business/UI code was modified without corresponding test coverage (`.test.` / `.spec.` / `__tests__/`).');
  }

  const { validApprovals, staleApprovals } = evaluateReviews({
    prAuthor: String(pr.userLogin || '').trim(),
    headSha: String(pr.headSha || '').trim(),
    reviewMetadataAvailable,
    reviews,
    authorizedReviewers: Array.isArray(ctx.authorizedReviewers) ? ctx.authorizedReviewers : AUTHORIZED_OWNER_LOGINS,
    soleOwnerLogins: Array.isArray(ctx.soleOwnerLogins) ? ctx.soleOwnerLogins : SOLE_REPO_OWNER_LOGINS,
    requiresReview: touchesProtectedBusiness || touchesProtectedGovernance || (impact !== null && impact !== 'NONE'),
    cleanBody,
    failures,
    messages,
  });

  return {
    failures,
    warnings,
    messages,
    metadata: {
      impact,
      matchedClasses,
      touchesProtectedBusiness,
      touchesProtectedGovernance,
      validApprovalsCount: validApprovals.length,
      staleApprovalsCount: staleApprovals.length,
    },
  };
}

module.exports = {
  AUTHORIZED_OWNER_LOGINS,
  VALID_CLASSIFICATIONS,
  VALID_IMPACTS,
  collapseReviewerStates,
  evaluatePrGovernance,
};
