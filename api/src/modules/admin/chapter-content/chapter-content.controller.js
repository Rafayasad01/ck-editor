// import promiseHandler from '#utilities/promise-handler';
import promiseHandler from '#utils/promise-handler';
import service from './chapter-content.service.js';

const getOne = async (req, res) => {
  const [error, result] = await promiseHandler(service.getOne(req));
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

const patch = async (req, res) => {
  const [error, result] = await promiseHandler(service.patch(req));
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

export default { getOne, patch };
