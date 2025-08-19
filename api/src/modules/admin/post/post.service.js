import model from '#models/post.model';
import { convertHTMLToPDF } from '#utils/htmlToPDF';
import HTTP_STATUS from '#utils/http-status';
import promiseHandler from '#utils/promise-handler';

const create = async (req) => {
  const promise = model.create(req);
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
    message: 'created successfully.',
    data: {
      ...result,
    },
  };
};

const update = async (req) => {
  const promise = model.update(req);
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
    message: 'updated successfully.',
    data: {
      ...result,
    },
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
  if (!result) {
    const err = new Error('Something went wrong, please try again later.');
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }
  return {
    code: HTTP_STATUS.OK,
    message: 'Data has been fetched successfully.',
    data: { total: result.total, list: result.totalList },
  };
};

const detail = async (req) => {
  const promise = model.detail(req);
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
    message: 'Data has been fetched successfully.',
    data: result,
  };
};

const fileUpload = async (req) => {
  const promise = model.fileUpload(req);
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
    message: 'Data has been fetched successfully.',
    data: result,
  };
};

const downloadFile = async (req) => {
  const promise = model.detail(req);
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
  console.log('result', result);
  const pdfBuffer = await convertHTMLToPDF(result.content);
  return {
    code: HTTP_STATUS.OK,
    message: 'Data has been fetched successfully.',
    data: pdfBuffer,
  };
};

export default {
  create,
  update,
  list,
  detail,
  fileUpload,
  downloadFile,
};
