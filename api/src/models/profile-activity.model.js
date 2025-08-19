import knex from '#utils/knex';
import MODULE from '#utils/module-names';

const list = async (req) => {
  const param = req.query;

  const query = knex(MODULE.ADMIN.PROFILE_ACTIVITY).andWhere((queryBuilder) => {
    if (param.search) {
      queryBuilder.orWhereRaw('name ILIKE ?', [`%${param.search}%`]);
    }
  });

  const queryList = query
    .clone()
    .orderBy('created_at', 'desc')
    .limit(param.size)
    .offset(param.page * param.size);

  const multiQuery = [query.clone().count(), queryList].join(';');
  const [[{ count }], list] = await knex.raw(multiQuery);

  return {
    list,
    total: parseInt(count, 10),
  };
};

export default {
  list,
};
