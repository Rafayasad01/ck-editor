import { Type } from '@sinclair/typebox';

const swagger = {
  create: {
    description: 'this will create post',
    tags: ['ADMIN|Post'],
    summary: 'create post',
    operationId: 'createPost',
    body: Type.Object(
      {
        title: Type.String(),
        content: Type.String(),
      },
      { additionalProperties: false }
    ),
  },
  update: {
    description: 'this will create post',
    tags: ['ADMIN|Post'],
    summary: 'create post',
    operationId: 'createPost',
    querystring: Type.Object(
      {
        pageId: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
    body: Type.Object(
      {
        title: Type.String(),
        content: Type.String(),
      },
      { additionalProperties: false }
    ),
  },
  list: {
    description: 'this will list pages',
    tags: ['ADMIN|Page'],
    summary: 'list pages',
    operationId: 'pageList',
    querystring: Type.Object(
      {
        page: Type.Integer({ default: 0, minimum: 0 }),
        size: Type.Integer({ default: 10, minimum: 10 }),
        search: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
  detail: {
    description: 'this will detail post',
    tags: ['ADMIN|Post'],
    summary: 'detail post',
    operationId: 'postDetail',
    querystring: Type.Object(
      {
        postId: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
  fileUpload: {
    description: 'this will detail post',
    tags: ['ADMIN|Post'],
    summary: 'detail post',
    operationId: 'postDetail',
    consumes: ['multipart/form-data'],
    body: Type.Object(
      {
        image: Type.Any({ isFile: true }),
      },
      { additionalProperties: false }
    ),
  },
  downloadFile: {
    description: 'this will download file',
    tags: ['ADMIN|Post'],
    summary: 'download file',
    operationId: 'postDownload',
    querystring: Type.Object(
      {
        postId: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
};

export default swagger;
