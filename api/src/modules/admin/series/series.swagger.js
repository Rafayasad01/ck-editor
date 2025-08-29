import { Type } from '@sinclair/typebox';

const swagger = {
  create: {
    description: 'this will create post',
    tags: ['ADMIN|Post'],
    summary: 'create post',
    operationId: 'createPost',
    body: Type.Object(
      {
        dept: Type.String(),
        title: Type.String({ minLength: 1 }),
        description: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
  list: {
    description: 'this will list pages',
    tags: ['ADMIN|Page'],
    summary: 'list pages',
    operationId: 'pageList',
    // params: Type.Object({
    //   departmentId: Type.String({ format: 'uuid' }),
    // }),
    querystring: Type.Object(
      {
        dept: Type.Optional(Type.String()),
        page: Type.Integer({ default: 0, minimum: 0 }),
        size: Type.Integer({ default: 10, minimum: 10 }),
        search: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
  treeNoParam: {
    description: 'Series tree (series with nested chapters) using ?dept=name',
    tags: ['Series'],
    summary: 'Series + Chapters (nested by dept name)',
    operationId: 'seriesTreeByDeptName',
    querystring: Type.Object(
      {
        dept: Type.Optional(Type.String()),
        search: Type.Optional(Type.String()),
        onlyPublishedChapters: Type.Optional(Type.String()),
      },
      { additionalProperties: false }
    ),
  },
};

export default swagger;
