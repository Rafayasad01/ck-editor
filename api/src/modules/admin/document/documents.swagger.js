import { Type } from '@sinclair/typebox';

const swagger = {
  list: {
    description: 'List series with their chapters and available document URLs',
    tags: ['Documents'],
    summary: 'List series → chapters (+content_url, docx_url, pdf_url)',
    operationId: 'documentsList',
    querystring: Type.Object({
      dept: Type.Optional(Type.String()), // filter by department name (ILIKE)
      seriesId: Type.Optional(Type.String()), // filter a single series
      offset: Type.Optional(Type.Integer({ minimum: 0, default: 0 })),
      limit: Type.Optional(
        Type.Integer({ minimum: 1, maximum: 50, default: 10 })
      ),
    }),
  },

  export: {
    description:
      'Generate and save DOCX/PDF for a chapter based on current editor_json',
    tags: ['Documents'],
    summary: 'Export chapter → DOCX/PDF',
    operationId: 'documentsExport',
    params: Type.Object({
      chapterId: Type.String(), // UUID
    }),
    body: Type.Object({
      format: Type.Optional(
        Type.Union(
          [Type.Literal('docx'), Type.Literal('pdf'), Type.Literal('both')],
          {
            default: 'both',
          }
        )
      ),
      html_css: Type.Optional(Type.String()), // optional custom CSS injected into export
    }),
  },
};

export default swagger;
