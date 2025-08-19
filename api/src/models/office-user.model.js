// import { textFilterHelper } from '#utils/db-query-helpers';
// import { hashAsync } from "#utilities/bcrypt";
// import HTTP_STATUS from '#utils/http-status';
// import promiseHandler from '#utils/promise-handler';
import MODULE from '#utils/module-names';
import knex from '#utils/knex';
const findByEmail = async (req, email) => {
  const result = await knex(MODULE.ADMIN.OFFICE_USER)
    .select('*')
    .where({ email })
    .first();

  return result;
};

const createUser = async (
  req,
  { fullname, email, password, department, user_role, profile_id }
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
    if (profile_id) {
      await trx(MODULE.ADMIN.PERMISSION).insert({
        user_id: user.id,
        profile_id,
      });
    }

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
const list = async (req, params) => {
  console.log(req, params);

  // /** @type {import('knex').Knex} */
  // const knex = req.knex;
  // const query = knex
  //   .from(MODULE.ADMIN.OFFICE_USER)
  //   .leftJoin(
  //     `${MODULE.ADMIN.OFFICE_USER_ROLE} as our`,
  //     "office_user.id",
  //     "=",
  //     "our.office_user"
  //   )
  //   .where({
  //     "office_user.tenant": params.tenant,
  //     "office_user.is_deleted": false,
  //     "office_user.user_type": "USER",
  //   })
  //   .andWhere((qb) => {
  //     if (params.branch) {
  //       qb.andWhere("our.branch", params.branch);
  //     }
  //   })
  //   .modify(
  //     textFilterHelper(params.search, [
  //       "office_user.first_name",
  //       "office_user.last_name",
  //       "office_user.email",
  //     ])
  //   );
  // const promise = query
  //   .clone()
  //   .select("office_user.*", "our.role")
  //   .orderBy("office_user.created_at", "desc")
  //   .offset(params.page * params.size)
  //   .limit(params.size);
  // const countPromise = query.clone().count("* as total");
  // const [error, result] = await promiseHandler(promise);
  // const [countError, countResult] = await promiseHandler(countPromise);
  // if (error || countError) {
  //   errorHandler(`something went wrong`, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  // }
  // if (!result || !countResult) {
  //   errorHandler(`No user found`, HTTP_STATUS.BAD_REQUEST);
  // }
  // return {
  //   list: result,
  //   total: Number(countResult[0].total),
  // };
};

export default {
  findByEmail,
  createUser,
  list,
  findEffectiveActivitiesByUserId,
};
