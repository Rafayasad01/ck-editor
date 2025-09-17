import promiseHandler from '#utils/promise-handler';
import service from './documents.service.js';
import { httpFromError } from '#utils/http-error';

const list = async (req, res) => {
  const [error, result] = await promiseHandler(service.list(req));
  if (error) {
    return res.status(httpFromError(error)).send({
      success: false,
      code: httpFromError(error),
      message: error.message,
      meta: error.meta,
    });
  }
  return res.status(result.code).send({ success: true, ...result });
};

const exportChapter = async (req, res) => {
  const [error, result] = await promiseHandler(service.exportChapter(req));
  if (error) {
    return res.status(error.code || 500).send({
      success: false,
      code: error.code || 500,
      message: error.message,
      meta: error.meta,
    });
  }
  return res.status(result.code).send({
    success: true,
    code: result.code,
    message: result.message,
    data: result.data,
  });
};

export default { list, exportChapter };
