// import { textFilterHelper } from '#utils/db-query-helpers';
// import { hashAsync } from "#utilities/bcrypt";
// import HTTP_STATUS from '#utils/http-status';
// import promiseHandler from '#utils/promise-handler';
import MODULE from '#utils/module-names';
import knex from '#utils/knex';
const T = {
  USERS: 'office_users',
  PERMS: 'permissions',
  PROFILES: 'profile_activities',
};
const findByEmail = async (req, email) => {
  const result = await knex(MODULE.ADMIN.OFFICE_USER)
    .select('*')
    .where({ email })
    .first();

  return result;
};

const createUser = async (
  req,
  { fullname, email, password, department, user_role }
) => {
  // const result = await knex(MODULE.ADMIN.OFFICE_USER)
  //   .insert({ fullname, email, password })
  //   .returning(['id', 'fullname', 'email']);

  // return result[0]; // Knex returns an array

  const result = await knex.transaction(async (trx) => {
    // 1) insert office user
    const inserted = await trx(MODULE.ADMIN.OFFICE_USER)
      .insert({
        fullname,
        email,
        password,
        department,
        user_role,
      })
      .returning('*');

    const user = inserted[0];

    // 2) insert permission
    // if (profile_id) {
    //   await trx(MODULE.ADMIN.PERMISSION).insert({
    //     user_id: user.id,
    //     profile_id,
    //   });
    // }

    return user;
  });

  return result;
};

const findEffectiveActivitiesByUserId = async (req, userId) => {
  const rows = await knex({ p: MODULE.ADMIN.PERMISSION })
    .innerJoin({ pa: MODULE.ADMIN.PROFILE_ACTIVITY }, function () {
      this.on('pa.id', '=', 'p.profile_id').andOn(
        'pa.is_active',
        '=',
        knex.raw('TRUE')
      );
    })
    // LATERAL unnest of pa.act_ids (uuid[]) with NULL-safe COALESCE
    .joinRaw(
      "JOIN LATERAL unnest(COALESCE(pa.act_ids, '{}'::uuid[])) AS act_id(id) ON TRUE"
    )
    .innerJoin({ a: MODULE.ADMIN.ACTIVITIES }, function () {
      this.on('a.id', '=', knex.raw('act_id.id')).andOn(
        'a.is_active',
        '=',
        knex.raw('TRUE')
      );
    })
    .where('p.user_id', userId)
    .andWhere('p.is_active', true)
    .distinct(
      'a.id',
      'a.name',
      'a.desc',
      'a.action',
      'a.show_on_menu',
      'a.is_active'
    )
    .orderBy('a.name', 'asc');

  return rows; // [{ id, name, desc, action, show_on_menu, is_active }, ...]
};

function modeFromProfileName(name = '') {
  if (name.endsWith('_all')) return 'View/Create/Update';
  if (name.endsWith('_creator')) return 'View/Create';
  return 'View'; // *_display (or anything else)
}

// Active = is_active=true AND (access_time IS NULL OR access_time > now)
function activePermsBase() {
  return knex({ p: T.PERMS })
    .leftJoin({ pa: T.PROFILES }, 'pa.id', 'p.profile_id')
    .where('p.is_active', true)
    .andWhere((b) =>
      b.whereNull('p.access_time').orWhere('p.access_time', '>', knex.fn.now())
    )
    .select(
      'p.id',
      'p.user_id',
      'p.profile_id',
      'p.access_time',
      'pa.name as profile_name'
    );
}
/**
 * List users WITH their active permissions (paged, filterable).
 * @param {Object} opts
 * @param {string} [opts.q]      search by fullname/email (ILIKE)
 * @param {('ALL'|'ACTIVE'|'INACTIVE')} [opts.status]
 * @param {number} [opts.limit]
 * @param {number} [opts.offset]
 * @returns {Promise<{rows: Array, total: number}>}
 */

const list = async ({ q = '', status = 'ALL', limit = 10, offset = 0 }) => {
  // page of users
  const pageRows = await knex({ u: T.USERS })
    .modify((qb) => {
      if (q) {
        qb.where((b) => {
          b.whereILike('u.fullname', `%${q}%`).orWhereILike(
            'u.email',
            `%${q}%`
          );
        });
      }
      if (status === 'ACTIVE') qb.andWhere('u.is_active', true);
      if (status === 'INACTIVE') qb.andWhere('u.is_active', false);
      qb.andWhere('u.user_role', 'USER');
    })
    .select(
      'u.id',
      'u.fullname',
      'u.email',
      'u.is_active',
      // 'u.last_login',
      'u.created_at'
    )
    .orderBy('u.fullname')
    .limit(limit)
    .offset(offset);

  const userIds = pageRows.map((r) => r.id);

  // fetch active permissions for only these users
  let perms = [];
  if (userIds.length) {
    perms = await activePermsBase().whereIn('p.user_id', userIds);
  }

  // console.log('perms:', perms);
  // console.log('pageRows:', pageRows);

  // index users, attach permissions
  const byUser = new Map();
  for (const u of pageRows) {
    byUser.set(u.id, {
      id: u.id,
      name: u.fullname,
      email: u.email,
      status: u.isActive ? 'Active' : 'InActive',
      // lastLogin: u.last_login,
      createdAt: u.createdAt,
      permissions: [],
    });
  }

  for (const p of perms) {
    const u = byUser.get(p.userId);
    if (!u) continue;
    const moduleKey = (p.profileName || '')
      .replace(/_(display|creator|all)$/, '')
      .replaceAll('_', ' ');
    u.permissions.push({
      id: p.id,
      profileId: p.profileId,
      profileName: p.profileName,
      moduleKey, // pretty for UI
      mode: modeFromProfileName(p.profileName),
      expiresAt: p.accessTime, // null => unlimited
    });
  }

  const [{ count }] = await knex({ u: T.USERS })
    .modify((qb) => {
      if (q) {
        qb.where((b) => {
          b.whereILike('u.fullname', `%${q}%`).orWhereILike(
            'u.email',
            `%${q}%`
          );
        });
      }
      if (status === 'ACTIVE') qb.andWhere('u.is_active', true);
      if (status === 'INACTIVE') qb.andWhere('u.is_active', false);
      qb.andWhere('u.user_role', 'USER');
    })
    .count({ count: '*' });

  return { rows: Array.from(byUser.values()), total: Number(count || 0) };
};

export default {
  findByEmail,
  createUser,
  list,
  findEffectiveActivitiesByUserId,
};
