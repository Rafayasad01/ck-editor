import { Type } from '@sinclair/typebox';

const swagger = {
  list: {
    description: 'List chapters for a series (paginated)',
    tags: ['Chapters'],
    summary: 'Chapters list by series',
    operationId: 'chaptersListBySeries',
    params: Type.Object({
      seriesId: Type.String({ format: 'uuid' }),
    }),
    querystring: Type.Object(
      {
        page: Type.Integer({ default: 0, minimum: 0 }),
        size: Type.Integer({ default: 10, minimum: 10 }),
        search: Type.Optional(Type.String()),
        status: Type.Optional(
          Type.Union([Type.Literal('draft'), Type.Literal('published')])
        ),
      },
      { additionalProperties: false }
    ),
  },
  create: {
    description:
      'Create a chapter (body.series_id required if no :seriesId param)',
    tags: ['Chapters'],
    summary: 'Create chapter',
    operationId: 'chapterCreate',
    body: Type.Object(
      {
        title: Type.String({ minLength: 1, maxLength: 256 }),
        series_id: Type.Optional(Type.String({ format: 'uuid' })), // optional if using param route
      },
      { additionalProperties: false }
    ),
  },
  createBySeriesId: {
    description: 'Autosave content for a chapter',
    tags: ['Chapter Content'],
    summary: 'Patch content (autosave)',
    operationId: 'chapterContentPatch',
    params: Type.Object({
      seriesId: Type.String({ format: 'uuid' }),
    }),
  },
};

export default swagger;
