const Admin = require('../models/admin.model');
const { APPS, AUDIT_ACTION_TYPES, ROLES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');
const { recordAuditEvent } = require('./audit.service');

let superAdminQueue = Promise.resolve();

function withSuperAdminLock(fn) {
  const next = superAdminQueue.then(fn, fn);
  superAdminQueue = next.catch(() => {});
  return next;
}

const isReplicaSetTransactionError = (err) =>
  /replica set|Transaction numbers are only allowed/i.test(String(err?.message || ''));

async function runWithOptionalTransaction(work) {
  if (typeof Admin.db?.startSession !== 'function') return work(null);
  const session = await Admin.db.startSession();
  try {
    let output;
    await session.withTransaction(async () => {
      output = await work(session);
    });
    return output;
  } catch (err) {
    if (isReplicaSetTransactionError(err)) return work(null);
    throw err;
  } finally {
    await session.endSession();
  }
}

async function lockWitnessSuperAdmin(targetId, session) {
  const filter = { _id: { $ne: targetId }, role: ROLES.SUPER_ADMIN, isActive: { $ne: false } };
  if (session && typeof Admin.findOneAndUpdate === 'function') {
    // Acquires WiredTiger write lock on another active SUPER_ADMIN doc inside the txn to prevent write skew.
    const witness = await Admin.findOneAndUpdate(filter, { $inc: { __v: 1 } }, { session, new: true });
    if (!witness) {
      throw Object.assign(new Error('Cannot remove or deactivate the last active Super Admin'), { status: 409 });
    }
    return;
  }
  const remaining = await Admin.countDocuments(filter);
  if (remaining < 1) {
    throw Object.assign(new Error('Cannot remove or deactivate the last active Super Admin'), { status: 409 });
  }
}

const listAdmins = async (query = {}) => {
  const filter = {};
  if (typeof query.role === 'string' && Object.values(ROLES).includes(query.role)) {
    filter.role = query.role;
  }
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;
  if (typeof query.q === 'string' && query.q.trim()) {
    filter.email = new RegExp(escapeRegex(query.q.trim()), 'i');
  }
  return await paginateModel(Admin, { filter, query, allowedSortFields: ['createdAt', 'email', 'role'] });
};

const createAdmin = async (data, actor = undefined) => {
  const actorObj = actor && typeof actor === 'object' ? actor : actor ? { _id: actor } : null;
  const normalizedEmail = String(data.email || '').trim().toLowerCase();
  const existing = await Admin.findOne({ email: normalizedEmail });
  if (existing) throw Object.assign(new Error('Admin with this email already exists'), { status: 409 });
  const created = await Admin.create({ ...data, email: normalizedEmail });
  await recordAuditEvent(
    {
      actor: actorObj,
      app: APPS.ADMIN,
      action: AUDIT_ACTION_TYPES.USER_CREATE,
      resourceType: 'Admin',
      resourceId: String(created._id),
      summary: `Created staff account (${created.role})`,
      metadata: { email: created.email, role: created.role, appRoles: created.appRoles || [] },
    },
    { strict: true },
  );
  console.info(`[AdminUsers] event=create actorId=${actorObj?._id || '-'} targetId=${created._id} role=${created.role}`);
  return created;
};

const updateAdmin = async (id, data, actor = undefined) =>
  withSuperAdminLock(() =>
    runWithOptionalTransaction(async (session) => {
      const actorObj = actor && typeof actor === 'object' ? actor : actor ? { _id: actor } : null;
      const actorId = actorObj?._id;
      const findQuery = Admin.findById(id);
      const admin = session && typeof findQuery?.session === 'function' ? await findQuery.session(session) : await findQuery;
      if (!admin) throw Object.assign(new Error('Admin not found'), { status: 404 });

      const isSelf = actorId && String(admin._id) === String(actorId);
      if (isSelf && data.isActive === false) {
        throw Object.assign(new Error('You cannot deactivate your own active account'), { status: 409 });
      }
      if (isSelf && data.role && data.role !== ROLES.SUPER_ADMIN && admin.role === ROLES.SUPER_ADMIN) {
        throw Object.assign(new Error('You cannot remove your own Super Admin role'), { status: 409 });
      }

      const wasActiveSuperAdmin = admin.role === ROLES.SUPER_ADMIN && admin.isActive !== false;
      const losesSuperAdmin =
        (data.role && data.role !== ROLES.SUPER_ADMIN) || data.isActive === false;
      if (wasActiveSuperAdmin && losesSuperAdmin) {
        await lockWitnessSuperAdmin(admin._id, session);
      }

      const prevRole = admin.role;
      const prevActive = admin.isActive !== false;
      if (data.email) admin.email = String(data.email).trim().toLowerCase();
      if (data.password) admin.password = data.password;
      if (data.role) admin.role = data.role;
      if (data.appRoles !== undefined) admin.appRoles = data.appRoles;
      if (data.isActive !== undefined) admin.isActive = data.isActive;

      const saved = await admin.save(session ? { session } : undefined);
      await recordAuditEvent(
        {
          actor: actorObj,
          app: APPS.ADMIN,
          action: AUDIT_ACTION_TYPES.USER_UPDATE,
          resourceType: 'Admin',
          resourceId: String(saved._id),
          summary: `Updated staff account (${prevRole} -> ${saved.role}, active=${saved.isActive !== false})`,
          metadata: {
            email: saved.email,
            previousRole: prevRole,
            nextRole: saved.role,
            previousActive: prevActive,
            nextActive: saved.isActive !== false,
            appRoles: saved.appRoles || [],
            passwordChanged: Boolean(data.password),
          },
        },
        { strict: true, session },
      );
      console.info(
        `[AdminUsers] event=update actorId=${actorId || '-'} targetId=${admin._id} role=${saved.role} active=${saved.isActive !== false}`,
      );
      return saved;
    }),
  );

const deleteAdmin = async (id, actor = undefined) =>
  withSuperAdminLock(() =>
    runWithOptionalTransaction(async (session) => {
      const actorObj = actor && typeof actor === 'object' ? actor : actor ? { _id: actor } : null;
      const actorId = actorObj?._id;
      if (actorId && String(id) === String(actorId)) {
        throw Object.assign(new Error('You cannot delete your own active account'), { status: 409 });
      }
      const findQuery = Admin.findById(id);
      const admin = session && typeof findQuery?.session === 'function' ? await findQuery.session(session) : await findQuery;
      if (!admin) throw Object.assign(new Error('Admin not found'), { status: 404 });

      if (admin.role === ROLES.SUPER_ADMIN && admin.isActive !== false) {
        await lockWitnessSuperAdmin(admin._id, session);
      }

      const delQuery = Admin.findByIdAndDelete(id);
      if (session && typeof delQuery?.session === 'function') await delQuery.session(session);
      else await delQuery;

      await recordAuditEvent(
        {
          actor: actorObj,
          app: APPS.ADMIN,
          action: AUDIT_ACTION_TYPES.USER_DELETE,
          resourceType: 'Admin',
          resourceId: String(id),
          summary: `Removed staff account (${admin.role})`,
          metadata: { email: admin.email, role: admin.role },
        },
        { strict: true, session },
      );
      console.info(`[AdminUsers] event=delete actorId=${actorId || '-'} targetId=${id}`);
      return admin;
    }),
  );

module.exports = { listAdmins, createAdmin, updateAdmin, deleteAdmin };
