import fs from 'fs/promises';
import path from 'node:path';
import knex from '#utils/knex';
import { toSlug } from '#utils/slug';
import { ensureUniqueSlug } from '#utils/slug-dedupe';
import { getNextOrder } from '#utils/order';
import HTTP_STATUS from '#utils/http-status';
import { getChapterPaths } from '#utils/chapterFs';
import uploadFile from '#utils/uploadFile';

// Resolve series_id from param or body
const resolveSeriesIdFromReq = async (kx, req) => {
  const paramId = req?.params?.seriesId;
  if (paramId) return paramId;
  const bodyId = req?.body?.series_id;
  if (bodyId) return bodyId;
  return undefined;
};

// ---------- LIST ----------
const listBySeries = async (req, trx) => {
  const kx = trx || knex;

  const seriesId = await resolveSeriesIdFromReq(kx, req);
  if (!seriesId) {
    const err = new Error('seriesId is required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }

  // validate series exists
  const series = await kx('series')
    .select('id')
    .where({ id: seriesId })
    .first();
  if (!series) {
    const err = new Error('Series not found');
    err.code = HTTP_STATUS.NOT_FOUND;
    throw err;
  }

  // 0-based paging (matches your swagger)
  let page = Number.parseInt(req?.query?.page ?? 0, 10);
  let size = Number.parseInt(req?.query?.size ?? 10, 10);
  const search = (req?.query?.search || '').trim();
  const status = (req?.query?.status || '').trim(); // 'draft' | 'published' | ''

  if (Number.isNaN(page) || page < 0) page = 0;
  if (Number.isNaN(size) || size < 10) size = 10;
  if (size > 200) size = 200;

  const whereBase = (qb) => {
    qb.where('series_id', seriesId);
    if (search) {
      qb.andWhere(function () {
        this.where('title', 'ilike', `%${search}%`).orWhere(
          'slug',
          'ilike',
          `%${search}%`
        );
      });
    }
    if (status === 'draft' || status === 'published') {
      qb.andWhere('status', status);
    }
  };

  const [countRow, rows] = await Promise.all([
    kx('chapters').modify(whereBase).count({ count: '*' }).first(),
    kx('chapters')
      .modify(whereBase)
      .orderBy([
        { column: 'order', order: 'asc' },
        { column: 'created_at', order: 'asc' },
      ])
      .limit(size)
      .offset(page * size),
  ]);

  const total = Number(countRow?.count || 0);
  return { total, totalList: rows };
};

// ---------- CREATE ----------
const create = async (req, trxOuter) => {
  const kx = trxOuter || knex;

  const series_id = await resolveSeriesIdFromReq(kx, req);
  const title = (req?.body?.title || '').trim();
  if (!series_id) {
    const err = new Error('series_id (or :seriesId param) is required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }
  if (!title) {
    const err = new Error('title is required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }

  const s = await kx('series').select('id').where({ id: series_id }).first();
  if (!s) {
    const err = new Error('Series not found');
    err.code = HTTP_STATUS.NOT_FOUND;
    throw err;
  }

  const created = await kx.transaction(async (t) => {
    // insert chapter
    const [chapter] = await t('chapters')
      .insert({
        id: t.fn.uuid(),
        series_id,
        title,
        slug: await ensureUniqueSlug(
          t,
          'chapters',
          'series_id',
          series_id,
          toSlug(title)
        ),
        order: await getNextOrder(t, 'chapters', 'series_id', series_id),
        status: 'draft',
      })
      .returning('*');

    // make paths
    const { dirRel, imagesRel, contentFilename } = await getChapterPaths(
      t,
      chapter.id
    );

    // ensure images folder exists upfront (optional, but nice)
    await fs.mkdir(path.resolve(imagesRel), { recursive: true });

    // write empty content.json
    const empty = Buffer.from(JSON.stringify({ pages: [] }, null, 2));
    const url = await uploadFile(empty, contentFilename, dirRel); // => http://host/public/uploads/docs/<dept>/<series>/<chapter>/content.json

    // create chapter_contents
    await t('chapter_contents')
      .insert({
        id: t.fn.uuid(),
        chapter_id: chapter.id,
        content_url: url,
        editor_json: t.raw(`'{}'::jsonb`),
        word_count: 0,
        page_count: 1,
      })
      .onConflict('chapter_id')
      .ignore();

    return chapter;
  });

  return created;
};

export default { listBySeries, create };
