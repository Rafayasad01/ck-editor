import model from '#models/series.model';
import HTTP_STATUS from '#utils/http-status';
import promiseHandler from '#utils/promise-handler';

const create = async (req) => {
  const [error, created] = await promiseHandler(model.create(req));
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  return {
    code: HTTP_STATUS.CREATED,
    message: 'Series created',
    data: created,
  };
};

const list = async (req) => {
  const promise = model.list(req);
  const [error, result] = await promiseHandler(promise);
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  if (!result) {
    const err = new Error('Something went wrong, please try again later.');
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  return {
    code: HTTP_STATUS.OK,
    message: 'Data has been fetched successfully.',
    data: { total: result.total, list: result.totalList },
  };
};

const tree = async (req) => {
  const [error, result] = await promiseHandler(model.listTree(req));
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  if (!result) {
    const err = new Error('Something went wrong, please try again later.');
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }

  return {
    code: HTTP_STATUS.OK,
    message: 'Data has been fetched successfully.',
    data: { total: result.length, list: result },
  };
};

export default {
  create,
  list,
  tree,
};
