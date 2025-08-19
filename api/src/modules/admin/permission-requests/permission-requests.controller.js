import promiseHandler from '#utils/promise-handler';
import service from './permission-requests.service.js';

const create = async (req, res) => {
  const log = req.logger;
  log.info('create attempt');

  const [error, result] = await promiseHandler(service.create(req));
  if (error) {
    log.error(`create failed: ${error.message}`);
    return res.status(error.code).send({
      success: false,
      code: error.code,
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

export default {
  create,
};
