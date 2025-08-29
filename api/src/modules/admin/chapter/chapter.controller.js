import promiseHandler from '#utils/promise-handler';
import service from './chapter.service.js';

const listBySeries = async (req, res) => {
  const [error, result] = await promiseHandler(service.listBySeries(req));
  if (error) {
    return res.status(error.code || 500).send({
      success: false,
      code: error.code || 500,
      message: error.message,
    });
  }
  return res.status(result.code).send({
    success: true,
    code: result.code,
    message: result.message,
    data: result.data, // { total, list }
  });
};

const create = async (req, res) => {
  const [error, result] = await promiseHandler(service.create(req));
  if (error) {
    return res.status(error.code || 500).send({
      success: false,
      code: error.code || 500,
      message: error.message,
    });
  }
  return res.status(result.code).send({
    success: true,
    code: result.code,
    message: result.message,
    data: result.data, // created chapter
  });
};

export default { listBySeries, create };
