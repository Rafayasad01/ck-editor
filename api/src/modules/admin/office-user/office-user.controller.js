import promiseHandler from '#utils/promise-handler';
import service from './office-user.service.js';

const login = async (req, res) => {
  const log = req.logger;
  log.info('Login attempt');

  const [error, result] = await promiseHandler(service.login(req));
  if (error) {
    log.error(`Login failed: ${error.message}`);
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

const register = async (req, res) => {
  const log = req.logger;
  log.info('Register attempt');

  const [error, result] = await promiseHandler(service.register(req));
  if (error) {
    log.error(`Register failed: ${error.message}`);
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

const list = async (req, res) => {
  const log = req.logger;
  log.info('list attempt');

  const [error, result] = await promiseHandler(service.list(req));
  if (error) {
    log.error(`List failed: ${error.message}`);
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
  login,
  register,
  list,
};
