import { Type } from '@sinclair/typebox';

const swagger = {
  getOne: {
    description: 'Get chapter content (editor state)',
    tags: ['Chapter Content'],
    summary: 'Get content by chapter',
    operationId: 'chapterContentGet',
    params: Type.Object({
      chapterId: Type.String({ format: 'uuid' }),
    }),
  },
  patch: {
    description: 'Autosave content for a chapter',
    tags: ['Chapter Content'],
    summary: 'Patch content (autosave)',
    operationId: 'chapterContentPatch',
    params: Type.Object({
      chapterId: Type.String({ format: 'uuid' }),
    }),
    body: Type.Object(
      {
        editor_json: Type.Any({}),
        word_count: Type.Integer({ default: 0 }),
        page_count: Type.Integer({ default: 1 }),
        last_edited_by: Type.Optional(Type.String({ format: 'uuid' })),
        client_updated_at: Type.Optional(Type.String()), // ISO string for optimistic concurrency
      },
      { additionalProperties: false }
    ),
  },
};

export default swagger;
