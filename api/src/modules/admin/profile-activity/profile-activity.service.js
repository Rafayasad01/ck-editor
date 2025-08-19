import model from '#models/profile-activity.model';
import HTTP_STATUS from '#utils/http-status';
import promiseHandler from '#utils/promise-handler';

const create = async (req) => {
  const promise = model.create(req.body);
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
    code: HTTP_STATUS.CREATED,
    message: 'Role created successfully.',
    data: result,
  };
};

const update = async (req) => {
  const promise = model.update(req.query.roleId, req.body);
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
    message: 'Role updated successfully.',
    data: result[0],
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

  return {
    code: HTTP_STATUS.OK,
    message: 'profile activities fetched successfully.',
    data: result,
  };
};

export default {
  create,
  update,
  list,
};
