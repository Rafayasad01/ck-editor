import { Type } from '@sinclair/typebox';

const StatusEnum = Type.Union([
  Type.Literal('PENDING'),
  Type.Literal('APPROVED'),
  Type.Literal('DECLINED'),
]);

const swagger = {
  list: {
    description: 'List modules with selectable permission profiles (LOV)',
    tags: ['ADMIN|Permission LOV'],
    summary: 'Permissions LOV',
    operationId: 'permissionsLovList',
  },
  create: {
    description: 'Create (or upgrade) a permission request',
    tags: ['ADMIN|Permission Requests'],
    summary: 'Request permissions for a module via profile',
    operationId: 'createPermissionRequest',
    body: Type.Object(
      {
        userId: Type.String({ format: 'uuid' }),
        profileId: Type.String({ format: 'uuid' }),
      },
      { additionalProperties: false }
    ),
  },
  permissionRequestList: {
    description: 'List requested permissions (pending/approved/declined)',
    tags: ['ADMIN|Permission Requests'],
    summary: 'List requested permissions',
    operationId: 'listRequestedPermissions',
    querystring: Type.Object({
      q: Type.Optional(Type.String()),
      status: Type.Optional(StatusEnum),
      offset: Type.Optional(Type.Integer({ minimum: 0, default: 0 })),
      limit: Type.Optional(
        Type.Integer({ minimum: 1, maximum: 10, default: 10 })
      ),
    }),
  },
  permissionResolve: {
    description: 'Resolve permission request by id (approve/deny)',
    tags: ['ADMIN|Permission Requests'],
    summary: 'Resolve permission request',
    operationId: 'resolvePermissionRequest',
    body: Type.Object(
      {
        requestId: Type.String({ format: 'uuid' }),
        action: Type.String(), // APPROVE or DENY
        accessDays: Type.Optional(Type.String()), // Number of days access is granted
        adminComments: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
  permissionRevoke: {
    description: 'Revoke permission by id',
    tags: ['ADMIN|Permission Requests'],
    summary: 'Revoke permission',
    operationId: 'revokePermission',
    params: Type.Object(
      {
        permissionId: Type.String({ format: 'uuid' }),
      },
      { additionalProperties: false }
    ),
    body: Type.Object(
      {
        reason: Type.Optional(Type.String()), // Reason for revocation
      },
      { additionalProperties: false }
    ),
  },
};

export default swagger;
