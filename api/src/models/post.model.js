import MODULE from '#utils/module-names';
import knex from '#utils/knex';
const create = async (req) =>
  await knex(MODULE.ADMIN.POST).insert(req.body).returning('*');

const update = async (req) =>
  await knex(MODULE.ADMIN.POST)
    .update(req.body)
    .where({ id: req.query.postId })
    .returning('*');

const list = async (req) => {
  const param = req.query;
  const query = knex(MODULE.ADMIN.POST).andWhere((queryBuilder) => {
    if (param.search) {
      queryBuilder.orWhereRaw('title ILIKE ?', [`%${param.search}%`]);
    }
  });

  const queryList = query
    .clone()
    .orderBy('created_at', 'desc')
    .limit(param.size)
    .offset(param.page * param.size);

  const multiQuery = [query.clone().count(), queryList].join(';');
  const [[{ count }], totalList] = await knex.raw(multiQuery);

  return {
    totalList,
    total: count,
  };
};

const detail = async (req) => {
  const param = req.query;
  const result = knex(MODULE.ADMIN.POST).where({ id: param.postId }).first();

  return result;
};

const fileUpload = async (req) => {
  const param = req.query;
  const result = knex(MODULE.ADMIN.POST).where({ id: param.postId }).first();

  return result;
};

export default {
  create,
  update,
  list,
  detail,
  fileUpload,
};
