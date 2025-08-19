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
        profileId: Type.String({ format: 'uuid' }),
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
    querystring: Type.Object(
      {
        page: Type.Integer({ default: 0, minimum: 0 }),
        size: Type.Integer({ default: 10, minimum: 10 }),
        search: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
};

export default swagger;
