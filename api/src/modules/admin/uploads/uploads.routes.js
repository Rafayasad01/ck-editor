// modules/admin/uploads.routes.js
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import uploadFile from '#utils/uploadFile';
import knex from '#utils/knex';
import { getChapterPaths } from '#utils/chapterFs';

export default async function uploadsRoutes(fastify) {
  /**
   * POST /api/v1/admin/upload/images
   * multipart form-data: file=<image>
   * optional: chapterId=<uuid> (query or form field)
   */
  fastify.post('/images', async (req, reply) => {
    // support both query and form field for chapterId
    const chapterId =
      (req.query && req.query.chapterId) ||
      (req.body && req.body.chapterId) ||
      null;

    let file = req.body?.file;
    if (Array.isArray(file)) file = file[0];

    if (!file || !file.buffer) {
      return reply
        .code(400)
        .send({ success: false, message: 'No file uploaded' });
    }
    if (!file.mimetype?.startsWith('image/')) {
      return reply
        .code(400)
        .send({ success: false, message: 'Only image files are allowed' });
    }

    const ext = path.extname(file.filename || '').toLowerCase() || '.png';
    const filename = `${Date.now()}-${randomUUID()}${ext}`;

    let targetDir = 'public/uploads/images';
    if (chapterId) {
      try {
        const { imagesDirRel } = await getChapterPaths(knex, chapterId);
        targetDir = imagesDirRel;
      } catch (e) {
        // fall back to generic if chapterId was invalid
        fastify.log.error(e);
      }
    }

    const url = await uploadFile(file.buffer, filename, targetDir);
    return reply.send({ success: true, data: { url } });
  });

  /**
   * POST /api/v1/admin/upload/docs
   * multipart form-data: file=<pdf/docx/txt...>
   * optional: chapterId=<uuid>
   * Saves the original document into the chapter folder (or generic docs).
   */
  fastify.post('/docs', async (req, reply) => {
    const chapterId =
      (req.query && req.query.chapterId) ||
      (req.body && req.body.chapterId) ||
      null;

    let file = req.body?.file;
    if (Array.isArray(file)) file = file[0];

    if (!file || !file.buffer) {
      return reply
        .code(400)
        .send({ success: false, message: 'No file uploaded' });
    }

    // Keep original extension; sanitize filename a bit
    const orig = file.filename || 'document.bin';
    const safeBase = orig.replace(/[^a-z0-9.\-_\s]/gi, '').trim() || 'document';
    const filename = `${Date.now()}-${safeBase}`;

    let targetDir = 'public/uploads/docs/_misc';
    if (chapterId) {
      try {
        const { dirRel } = await getChapterPaths(knex, chapterId);
        targetDir = dirRel; // store original doc next to content.json
      } catch (e) {
        fastify.log.error(e);
      }
    }

    const url = await uploadFile(file.buffer, filename, targetDir);
    return reply.send({ success: true, data: { url } });
  });
}
