import { Type } from '@sinclair/typebox';

const swagger = {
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
};

export default swagger;
