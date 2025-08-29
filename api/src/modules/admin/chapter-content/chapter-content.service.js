import model from '#models/chapter-content.model';
import HTTP_STATUS from '#utils/http-status';
import promiseHandler from '#utils/promise-handler';

const getOne = async (req) => {
  const [error, row] = await promiseHandler(model.getOne(req));
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  if (!row) {
    const err = new Error('Content not found');
    err.code = HTTP_STATUS.NOT_FOUND;
    throw err;
  }
  return {
    code: HTTP_STATUS.OK,
    message: 'OK',
    data: row,
  };
};

const patch = async (req) => {
  const [error, updated] = await promiseHandler(model.patch(req));
  if (error) {
    const err = new Error(error.detail ?? error.message);
    err.code = error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  return {
    code: HTTP_STATUS.OK,
    message: 'Saved',
    data: updated,
  };
};

export default { getOne, patch };
