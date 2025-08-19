import knex from '#utils/knex';
import MODULE from '#utils/module-names';

const list = async (req) => {
  const param = req.query;

  const query = knex(MODULE.ADMIN.ROLE).andWhere((queryBuilder) => {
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

function create({ name, desc }) {
  return knex(MODULE.ADMIN.ROLE)
    .insert({ name, desc })
    .returning(['id', 'name', 'desc', 'is_active', 'created_at', 'updated_at']);
}

function update(id, { name, desc, is_active }) {
  return knex(MODULE.ADMIN.ROLE)
    .where({ id })
    .update({ name, desc, is_active, updated_at: knex.fn.now() })
    .returning(['id', 'name', 'desc', 'is_active', 'updated_at']);
}

export default {
  list,
  create,
  update,
};
