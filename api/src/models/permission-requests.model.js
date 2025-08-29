// models/requestedPermissions.model.js
import knex, { knexifyIlike } from '#utils/knex';
const TABLES = {
  REQUESTS: 'requested_permissions',
  PERMISSIONS: 'permissions',
  PERMISSION_AUDIT: 'permission_audits',
};
const MODE_FROM_PROFILE_SUFFIX = {
  display: 'View',
  creator: 'View/Create',
  all: 'View/Create/Update',
};

function parsePositiveInt(n) {
  if (n === null || n === undefined) return null;
  const x = Number(n);
  return Number.isFinite(x) && x > 0 ? Math.floor(x) : null;
}

// ---- Profile helpers ----
const SUFFIXES = ['_display', '_creator', '_all'];
async function findProfileWithActions(trx, profileId) {
  // Fetch the profile activity row
  const profile = await trx('profile_activities')
    .select('id', 'name', 'act_ids', 'is_active', 'created_at', 'updated_at')
    .where({ id: profileId, is_active: true })
    .first();

  if (!profile) return null;

  return {
    id: profile.id,
    name: profile.name,
    act_ids: profile.act_ids,
    is_active: profile.is_active,
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  };
}

// ---- Requested Permissions ----
async function findPendingRequestByUserAndModule(trx, userId, moduleKey) {
  return await trx('requested_permissions')
    .where({ user_id: userId, module_key: moduleKey, status: 'PENDING' })
    .first();
}

async function upgradePendingRequest(trx, requestId, newMode) {
  const rows = await trx('requested_permissions')
    .where({ id: requestId })
    .update(
      {
        requested_mode: newMode,
        updated_at: trx.fn.now(),
      },
      [
        'id',
        'user_id',
        'module_key',
        'requested_mode',
        'status',
        'created_at',
        'updated_at',
      ]
    );

  return rows[0];
}

async function createRequest(
  trx,
  { userId, profileId, moduleKey, requestedMode }
) {
  const rows = await trx('requested_permissions')
    .insert({
      user_id: userId,
      profile_id: profileId,
      module_key: moduleKey,
      requested_mode: requestedMode,
      status: 'PENDING',
    })
    .returning([
      'id',
      'user_id',
      'module_key',
      'requested_mode',
      'status',
      'created_at',
      'updated_at',
    ]);

  return rows[0];
}

async function fetchProfilesForLov(trx) {
  const rows = await trx('profile_activities')
    .select('id', 'name', 'is_active')
    .where({ is_active: true })
    .andWhere(function () {
      this.where('name', 'like', '%_display')
        .orWhere('name', 'like', '%_creator')
        .orWhere('name', 'like', '%_all');
    });

  // keep only expected suffixes
  return rows.filter((r) => SUFFIXES.some((s) => r.name.endsWith(s)));
}

async function approve({ requestId, accessDays, adminComments }) {
  const now = new Date();

  return knex
    .transaction(async (trx) => {
      // 1) Load request (camelCase aliases)
      const request = await trx(TABLES.REQUESTS)
        .select(
          'id',
          'user_id as userId',
          'profile_id as profileId',
          'status',
          'module_key as moduleKey',
          'requested_mode as requestedMode',
          'created_at as createdAt',
          'updated_at as updatedAt'
        )
        .where({ id: requestId })
        .first();

      if (!request) {
        const err = new Error('Request not found');
        err.code = 404;
        throw err;
      }
      if (request.status !== 'PENDING') {
        const err = new Error('Only PENDING requests can be resolved');
        err.code = 409;
        throw err;
      }
      if (!request.userId || !request.profileId) {
        const err = new Error('Request is missing userId/profileId');
        err.code = 500;
        throw err;
      }

      // 2) Decide full vs partial
      const days = parsePositiveInt(accessDays); // null/undefined => full access
      const fullAccess = days === null;
      const accessTime = fullAccess
        ? null
        : new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      // 3) UPSERT permission on (user_id, profile_id)
      // If a row exists (even inactive), update it instead of inserting a duplicate.
      const upsertPayload = {
        user_id: request.userId,
        profile_id: request.profileId,
        is_active: true,
        access_time: accessTime, // null => unlimited
        updated_at: now,
      };

      // If your table requires created_at on insert, add it here:
      const [permission] = await trx(TABLES.PERMISSIONS)
        .insert({ ...upsertPayload, created_at: now })
        .onConflict(['user_id', 'profile_id'])
        .merge(upsertPayload)
        .returning('*');

      // 4) Mark request approved
      const [updatedReq] = await trx(TABLES.REQUESTS)
        .where({ id: requestId })
        .update(
          {
            status: 'APPROVED',
            admin_comment: adminComments ?? null, // column is admin_comment (singular) in your data
            resolved_at: now,
            updated_at: now,
          },
          '*'
        );

      return { request: updatedReq, permission, fullAccess };
    })
    .catch((err) => {
      // Normalize PG unique violation to a clean HTTP status
      if (err && err.code === '23505') {
        const e = new Error('Permission already exists for this user/profile');
        e.code = 409; // HTTP Conflict
        throw e;
      }
      throw err;
    });
}

async function decline({ requestId, adminComments }) {
  const now = new Date();

  return knex.transaction(async (trx) => {
    const request = await trx(TABLES.REQUESTS)
      .select('id', 'status')
      .where({ id: requestId })
      .first();

    if (!request) {
      const err = new Error('Request not found');
      err.code = 404;
      throw err;
    }
    if (request.status !== 'PENDING') {
      const err = new Error('Only PENDING requests can be resolved');
      err.code = 409;
      throw err;
    }

    const [updatedReq] = await trx(TABLES.REQUESTS)
      .where({ id: requestId })
      .update(
        {
          status: 'DECLINED',
          admin_comment: adminComments ?? null,
          resolved_at: now,
          updated_at: now,
        },
        '*'
      );

    return { request: updatedReq };
  });
}

// Be defensive: always operate on a string
function normalizeRequestedMode(profileName) {
  const name = typeof profileName === 'string' ? profileName : '';

  // *_display | *_creator | *_all
  if (name.endsWith('_all')) return MODE_FROM_PROFILE_SUFFIX.all; // "View/Create/Update"
  if (name.endsWith('_creator')) return MODE_FROM_PROFILE_SUFFIX.creator; // "View/Create"
  if (name.endsWith('_display')) return MODE_FROM_PROFILE_SUFFIX.display; // "View"
  return 'View';
}

async function permissionRequestList({ status, q, limit, offset }) {
  // Base query with joins
  const base = knex('requested_permissions as rp')
    .leftJoin('office_users as u', 'u.id', 'rp.user_id')
    .leftJoin('profile_activities as pa', 'pa.id', 'rp.profile_id')
    .modify((qb) => {
      if (status) qb.where('rp.status', status);
      if (q) {
        qb.andWhere((b) => {
          // search in full name or email
          b.where(knexifyIlike('u.fullname'), `%${q}%`).orWhere(
            knexifyIlike('u.email'),
            `%${q}%`
          );
        });
      }
    })
    .select(
      'rp.id',
      'rp.user_id',
      'rp.profile_id',
      'rp.status',
      'rp.created_at',
      'u.fullname as user_fullname',
      'u.email as user_email',
      'pa.name as profile_name'
    )
    .orderBy('rp.created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const rows = await base;

  // Normalize requested_mode in JS from profile_name to keep SQL simple
  const normalizedRows = rows.map((r) => {
    const profileName = typeof r.profileName === 'string' ? r.profileName : '';
    return {
      ...r,
      requested_mode: normalizeRequestedMode(profileName),
    };
  });

  // total
  const [{ count }] = await knex('requested_permissions as rp')
    .leftJoin('office_users as u', 'u.id', 'rp.user_id')
    .leftJoin('profile_activities as pa', 'pa.id', 'rp.profile_id')
    .modify((qb) => {
      if (status) qb.where('rp.status', status);
      if (q) {
        qb.andWhere((b) => {
          b.where(knexifyIlike('u.fullname'), `%${q}%`).orWhere(
            knexifyIlike('u.email'),
            `%${q}%`
          );
        });
      }
    })
    .count({ count: '*' });

  return { rows: normalizedRows, total: count };
}

async function permissionRevoke({ permissionId, reason, adminId }) {
  return knex.transaction(async (trx) => {
    console.log('for audit trail, reason:', reason, adminId);

    const before = await trx(TABLES.PERMISSIONS)
      .select('*')
      .where({ id: permissionId })
      .first();

    if (!before) {
      const e = new Error('Permission not found');
      e.code = 404;
      throw e;
    }
    if (before.is_active === false) {
      // already inactive; treat as success
      return { before, after: before };
    }

    // set inactive
    const [after] = await trx(TABLES.PERMISSIONS)
      .where({ id: permissionId })
      .update({ is_active: false, updated_at: new Date() }, '*');

    // optional: audit trail
    // if (TABLES.PERMISSION_AUDIT) {
    //   await trx(TABLES.PERMISSION_AUDIT).insert({
    //     id: knex.fn.uuid(),
    //     admin_user_id: adminId || null,
    //     permission_id: after.id,
    //     action: 'REVOKE',
    //     performed_by: adminId || null,
    //     note: reason || null,
    //     created_at: new Date(),
    //   });
    // }

    return { before, after };
  });
}

export default {
  findProfileWithActions,
  findPendingRequestByUserAndModule,
  permissionRevoke,
  upgradePendingRequest,
  createRequest,
  fetchProfilesForLov,
  approve,
  decline,
  permissionRequestList,
};
