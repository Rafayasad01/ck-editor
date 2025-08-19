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

  log.info('This is a get user list log message', res);
  return new Date().toISOString();

  // log.verbose(`RequestId:: ${req.id}\nHandling ${req.method} ${req.url} Route`);
  // const params = {
  //   ...req.user,
  //   ...req.params,
  //   ...req.query,
  // };
  // const promise = service.list(req, params);
  // const [error, result] = await promiseHandler(promise);
  // if (error) {
  //   log.verbose(
  //     `RequestId:: ${req.id}\nHandling Completed With Error On ${req.method} ${req.url} Route`
  //   );
  //   log.error(
  //     `${error.message}\nRequestId:: ${req.id}\nTrace:: ${error.stack}`
  //   );

  //   return res.status(error.code).send({
  //     success: false,
  //     code: error.code,
  //     message: error.message,
  //     data: result.data,
  //   });
  // }
  // log.verbose(
  //   `RequestId:: ${req.id}\nHandling Completed With Success On ${req.method} ${req.url} Route`
  // );

  // return res.status(result.code).send({
  //   success: true,
  //   code: result.code,
  //   message: result.message,
  //   data: result.data,
  // });
};

export default {
  login,
  register,
  list,
  // logout,
};
