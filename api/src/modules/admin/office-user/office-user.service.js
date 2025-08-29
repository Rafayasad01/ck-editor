import model from '#models/office-user.model';
import HTTP_STATUS from '#utils/http-status';
import promiseHandler from '#utils/promise-handler';
import { hashAsync, isVerifyAsync } from '#utils/bcrypt';

const login = async (req) => {
  const { email, password } = req.body;
  const [error, user] = await promiseHandler(model.findByEmail(req, email));
  if (error || !user) {
    const err = new Error('Invalid credentials');
    err.code = HTTP_STATUS.UNAUTHORIZED;
    throw err;
  }

  const match = await isVerifyAsync(password, user.password);
  if (!match) {
    const err = new Error('Invalid credentials');
    err.code = HTTP_STATUS.UNAUTHORIZED;
    throw err;
  }

  const [permErr, activities] = await promiseHandler(
    model.findEffectiveActivitiesByUserId(req, user.id)
  );
  if (permErr) {
    // Don’t leak internals on login path
    const err = new Error('Failed to resolve permissions');
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }

  delete user.password;

  return {
    code: HTTP_STATUS.OK,
    message: 'Signed in successfully.',
    data: {
      ...user,
      permissions: activities,
    },
  };
};

const register = async (req) => {
  const { fullname, email, password, department, userRole } = req.body;

  const hashedPassword = await hashAsync(password, 10);
  const userData = {
    fullname,
    email,
    password: hashedPassword,
    department,
    user_role: userRole,
    // profile_id: profileId,
  };

  const [error, result] = await promiseHandler(model.createUser(req, userData));
  if (error) {
    const err = new Error(error.message || 'Failed to register user');
    err.code = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    throw err;
  }

  delete result.password;

  return {
    code: HTTP_STATUS.CREATED,
    message: 'User registered successfully.',
    data: result,
  };
};

const list = async (req, params) => {
  console.log('params :>> ', params);
  const {
    q = '',
    status = 'ALL', // ALL | ACTIVE | INACTIVE
    limit = 10,
    offset = 0,
  } = req.query || {};

  const { rows, total } = await model.list({
    q: String(q).trim(),
    status: String(status).toUpperCase(),
    limit: Number(limit),
    offset: Number(offset),
  });

  return {
    code: HTTP_STATUS.OK,
    data: {
      list: rows,
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  };
};

export default {
  login,
  list,
  register,
  // logout,
};
