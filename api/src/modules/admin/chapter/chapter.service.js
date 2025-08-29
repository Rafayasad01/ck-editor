import HTTP_STATUS from '#utils/http-status';
import model from '#models/chapter.model';
import promiseHandler from '#utils/promise-handler';

const listBySeries = async (req) => {
  const [error, result] = await promiseHandler(model.listBySeries(req));
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  return {
    code: HTTP_STATUS.OK,
    message: 'OK',
    data: { total: result.total, list: result.totalList },
  };
};

const create = async (req) => {
  const [error, created] = await promiseHandler(model.create(req));
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  return {
    code: HTTP_STATUS.CREATED,
    message: 'Chapter created',
    data: created,
  };
};

export default { listBySeries, create };
