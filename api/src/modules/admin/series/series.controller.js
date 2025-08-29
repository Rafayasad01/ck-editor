// import promiseHandler from '#utilities/promise-handler';
import promiseHandler from '#utils/promise-handler';
import service from './series.service.js';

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
    data: result.data,
  });
};

const list = async (req, res) => {
  const [error, result] = await promiseHandler(service.list(req));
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
    data: result.data,
  });
};

const tree = async (req, res) => {
  const [error, result] = await promiseHandler(service.tree(req));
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

export default {
  create,
  list,
  tree,
};
