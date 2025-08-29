import { Type } from '@sinclair/typebox';

const swagger = {
  register: {
    description: 'Register a new office user',
    tags: ['ADMIN|Office User'],
    summary: 'Register office user',
    operationId: 'officeUserRegister',
    body: Type.Object(
      {
        fullname: Type.String(),
        email: Type.String({ format: 'email' }),
        password: Type.String({ minLength: 3 }),
        department: Type.Optional(Type.String()),
        // profileId: Type.String({ format: 'uuid' }),
        userRole: Type.String(), // e.g. 'SUPER_USER' | 'USER' | 'OFFICE_USER'
      },
      { additionalProperties: false }
    ),
  },
  login: {
    description: 'this will sign in office user',
    tags: ['ADMIN|Office User'],
    summary: 'sign in office user',
    operationId: 'officeUserSignIn',
    body: Type.Object(
      {
        email: Type.String(),
        password: Type.String({ minLength: 3 }),
      },
      { additionalProperties: false }
    ),
  },
  logout: {
    description: 'this will sign out office user',
    tags: ['ADMIN|Office User'],
    summary: 'sign out office user',
    operationId: 'officeUserSignOut',
    body: Type.Object(
      {
        invalidateAllTokens: Type.Boolean(),
      },
      { additionalProperties: false }
    ),
  },
  list: {
    description: 'this will list office users',
    tags: ['ADMIN|Office User'],
    summary: 'list office user',
    operationId: 'officeUseList',
    querystring: Type.Object({
      q: Type.Optional(Type.String()),
      status: Type.Optional(Type.String()),
      offset: Type.Optional(Type.Integer({ minimum: 0, default: 0 })),
      limit: Type.Optional(
        Type.Integer({ minimum: 1, maximum: 10, default: 10 })
      ),
    }),
  },
};

export default swagger;
