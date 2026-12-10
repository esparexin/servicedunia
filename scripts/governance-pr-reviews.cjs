'use strict';

const AUTHORIZED_OWNER_LOGINS = ['esparexin'];
const SOLE_REPO_OWNER_LOGINS = ['esparexin'];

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

  if (latestByReviewer.some((r) => r.state === 'APPROVED' && prAuthor && r.userLogin === prAuthor)) {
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

  if (/^\s*-\s*\[[xX]\]\s*.*(?:owner|approved|merge\s+authorized)/im.test(cleanBody) && validApprovals.length === 0) {
    failures.push('PR body asserts owner approval without trusted GitHub `APPROVED` review metadata.');
  }

  return { validApprovals, staleApprovals };
}

module.exports = {
  AUTHORIZED_OWNER_LOGINS,
  SOLE_REPO_OWNER_LOGINS,
  collapseReviewerStates,
  evaluateReviews,
};
