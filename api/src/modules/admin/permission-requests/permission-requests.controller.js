import HTTP_STATUS from '#utils/http-status';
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

const list = async (req, res) => {
  const log = req.logger;
  log.info('list attempt');

  const [error, result] = await promiseHandler(service.list());
  if (error) {
    return res.status(error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR).send({
      success: false,
      code: error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR,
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

const permissionResolve = async (req, res) => {
  const log = req.logger;
  log.info('permissionResolve attempt');

  const [error, result] = await promiseHandler(service.permissionResolve(req));
  if (error) {
    return res.status(error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR).send({
      success: false,
      code: error.code || HTTP_STATUS.INTERNAL_SERVER_ERROR,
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

const permissionRevoke = async (req, reply) => {
  console.log('req.params :>> ', req.params, req.body);

  try {
    const { permissionId } = req.params;
    const { reason, adminId } = req.body || {}; // optional

    const result = await service.permissionRevoke({
      permissionId,
      reason,
      adminId,
    });
    return reply.code(200).send({
      success: true,
      code: 200,
      message: 'Permission revoked.',
      data: result,
    });
  } catch (err) {
    const status = Number(err.code) || 500;
    return reply.code(status).send({
      success: false,
      code: status,
      message: err.message || 'Revoke failed',
    });
  }
};

const permissionRequestList = async (req, res) => {
  const log = req.logger;
  log.info('List requested permissions');

  const [error, result] = await promiseHandler(
    service.permissionRequestList(req)
  );
  if (error) {
    log.error(`List failed: ${error.message}`);
    return res.status(error.code || 500).send({
      success: false,
      code: error.code || 500,
      message: error.message || 'Failed to list requests',
    });
  }

  return res.status(200).send({
    success: true,
    code: 200,
    message: 'Requested permissions fetched successfully.',
    data: result,
  });
};

export default {
  create,
  list,
  permissionResolve,
  permissionRequestList,
  permissionRevoke,
};
