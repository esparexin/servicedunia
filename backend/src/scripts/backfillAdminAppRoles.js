require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const fs = require('node:fs');
const { appRolesListSchema } = require('@servicedunia/contracts');
const { connectDB, disconnectDB } = require('../config/db');
const Admin = require('../models/admin.model');
const { APPS, AUDIT_ACTION_TYPES, ROLES } = require('../constants');
const { recordAuditEvent } = require('../services/audit.service');

/**
 * Safe, idempotent backfill of owner-approved appRoles for existing ADMIN accounts.
 * Defaults to dry-run; requires `--confirm-apply --map=<path.json>` to write.
 */
async function backfillAdminAppRoles({
  apply = false,
  confirmApply = false,
  assignmentMap = {},
  adminModel = Admin,
  auditFn = recordAuditEvent,
} = {}) {
  const shouldWrite = Boolean(apply && confirmApply);
  const docs = await adminModel.find({}).select('_id email role appRoles isActive tokenVersion');
  const report = { mode: shouldWrite ? 'apply' : 'dry-run', total: docs.length, updated: 0, skipped: 0, unassigned: [] };

  for (const doc of docs) {
    if (doc.role === ROLES.SUPER_ADMIN) {
      report.skipped += 1;
      continue;
    }
    const emailKey = String(doc.email || '').trim().toLowerCase();
    const targetRoles = assignmentMap[emailKey];
    if (!targetRoles) {
      if (!Array.isArray(doc.appRoles) || doc.appRoles.length === 0) report.unassigned.push(emailKey);
      report.skipped += 1;
      continue;
    }
    const validated = appRolesListSchema.parse(targetRoles);
    const currentStr = JSON.stringify((doc.appRoles || []).map((r) => ({ app: r.app, role: r.role })));
    const nextStr = JSON.stringify(validated);
    if (currentStr === nextStr) {
      report.skipped += 1;
      continue;
    }
    if (shouldWrite) {
      doc.appRoles = validated;
      await doc.save();
      await auditFn(
        {
          app: APPS.ADMIN,
          action: AUDIT_ACTION_TYPES.USER_UPDATE,
          resourceType: 'Admin',
          resourceId: String(doc._id),
          summary: `Backfilled appRoles via migration (${validated.length} assignments)`,
          metadata: { email: doc.email, appRoles: validated },
        },
        { strict: true },
      );
    }
    report.updated += 1;
  }
  return report;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const confirmApply = args.includes('--confirm-apply');
  const mapArg = args.find((a) => a.startsWith('--map='));
  const assignmentMap = mapArg ? JSON.parse(fs.readFileSync(mapArg.slice(6), 'utf-8')) : {};
  (async () => {
    await connectDB();
    try {
      const res = await backfillAdminAppRoles({ apply, confirmApply, assignmentMap });
      console.log(JSON.stringify(res, null, 2));
    } finally {
      await disconnectDB();
    }
  })().catch((err) => {
    console.error('Backfill failed:', err.message);
    process.exit(1);
  });
}

module.exports = { backfillAdminAppRoles };
