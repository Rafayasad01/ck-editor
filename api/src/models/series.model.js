import knex from '#utils/knex';
import { toSlug } from '#utils/slug';
import { ensureUniqueSlug } from '#utils/slug-dedupe';
import { getNextOrder } from '#utils/order';
import HTTP_STATUS from '#utils/http-status';

const resolveDepartmentIdFromReq = async (kx, req) => {
  // 1) If a UUID is already provided in params, prefer it
  const paramId = req?.params?.departmentId;
  if (paramId) return paramId;

  console.log('req.body.dept', req.query);

  // 2) Otherwise try human name "dept" from query/body
  const deptName =
    (req?.query && req.query.dept) || (req?.body && req.body.dept);

  console.log('deptName', deptName);

  if (!deptName) return undefined;

  const row = await kx('departments')
    .select('id')
    .whereRaw('LOWER(name) = LOWER(?)', [String(deptName).trim()])
    .first();

  return row ? row.id : undefined;
};

const create = async (req, trx) => {
  const kx = trx || knex;

  const title = (req?.body?.title || '').trim();
  const description = req?.body?.description ?? null;

  if (!title) {
    const err = new Error('Title is required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }

  // Resolve department id from id or name
  const department_id = await resolveDepartmentIdFromReq(kx, req);
  if (!department_id) {
    const err = new Error('department_id or dept (name) is required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }

  // Validate department exists
  const dept = await kx('departments')
    .select('id')
    .where({ id: department_id })
    .first();
  if (!dept) {
    const err = new Error('Department not found');
    err.code = HTTP_STATUS.NOT_FOUND;
    throw err;
  }

  // Transaction: slug de-dupe + next order + insert
  const created = await kx.transaction(async (t) => {
    const baseSlug = toSlug(title);
    const uniqueSlug = await ensureUniqueSlug(
      t,
      'series',
      'department_id',
      department_id,
      baseSlug
    );
    const order = await getNextOrder(
      t,
      'series',
      'department_id',
      department_id
    );

    const rows = await t('series')
      .insert({
        id: t.fn.uuid(),
        department_id,
        title,
        slug: uniqueSlug,
        order,
        description,
      })
      .returning('*');

    return rows[0];
  });

  return created;
};

const list = async (req, trx) => {
  const kx = trx || knex;

  const departmentId = await resolveDepartmentIdFromReq(kx, req);

  // 0-based page (first page = 0)
  let page = Number.parseInt(req?.query?.page ?? 0, 10);
  let size = Number.parseInt(req?.query?.size ?? 10, 10);
  const search = (req?.query?.search || '').trim();

  if (Number.isNaN(page) || page < 0) page = 0;
  if (Number.isNaN(size) || size < 10) size = 10;
  if (size > 200) size = 200;

  // Use table alias "s" to avoid ambiguity
  const whereBase = (qb) => {
    if (departmentId) qb.where('s.department_id', departmentId);
    if (search) {
      qb.andWhere(function () {
        this.where('s.title', 'ilike', `%${search}%`)
          .orWhere('s.slug', 'ilike', `%${search}%`)
          .orWhere('s.description', 'ilike', `%${search}%`);
      });
    }
  };

  // total count
  const totalRow = await kx('series as s')
    .modify(whereBase)
    .count({ count: '*' })
    .first();
  const total = Number(totalRow?.count || 0);

  // page slice with chapter counts
  const totalList = await kx
    .select(
      's.*',
      // cast to int so node-postgres returns a number (not text)
      kx.raw('COALESCE(c.cnt, 0)::int AS chapter_count')
    )
    .from({ s: 'series' })
    .leftJoin(
      // subquery: count chapters per series
      kx('chapters')
        .select('series_id')
        .count({ cnt: '*' })
        .groupBy('series_id')
        .as('c'),
      'c.series_id',
      's.id'
    )
    .modify(whereBase)
    .orderBy([
      { column: 's."order"', order: 'asc' }, // "order" is a reserved word: quote it
      { column: 's.created_at', order: 'asc' },
    ])
    .limit(size)
    .offset(page * size);

  return { total, totalList };
};

const listTree = async (req, trx) => {
  const kx = trx || knex;

  const departmentId = await resolveDepartmentIdFromReq(kx, req);
  const search = (req?.query?.search || '').trim();
  const onlyPublishedChapters =
    String(req?.query?.onlyPublishedChapters || '').toLowerCase() === 'true';

  // If a dept param/name was provided but not found -> empty
  if ((req?.params?.departmentId || req?.query?.dept) && !departmentId) {
    return [];
  }

  // --- Series base query (alias to camelCase fields) ---
  const seriesQ = kx({ s: 'series' }).select([
    's.id',
    kx.raw('s.department_id AS "departmentId"'),
    's.title',
    's.slug',
    kx.raw('s."order" AS "order"'),
    's.description',
    kx.raw('s.is_active AS "isActive"'),
    kx.raw('s.created_at AS "createdAt"'),
    kx.raw('s.updated_at AS "updatedAt"'),
  ]);

  if (departmentId) {
    seriesQ.where('s.department_id', departmentId);
  }

  if (search) {
    seriesQ.andWhere(function () {
      this.where('s.title', 'ilike', `%${search}%`).orWhereIn(
        's.id',
        kx({ c: 'chapters' })
          .select('c.series_id')
          .where('c.title', 'ilike', `%${search}%`)
      );
    });
  }

  const seriesRows = await seriesQ.orderBy([
    { column: 's."order"', order: 'asc' },
    { column: 's.created_at', order: 'asc' },
  ]);

  if (!seriesRows.length) return [];

  // --- Chapters for those series (alias to camelCase) ---
  const seriesIds = seriesRows.map((s) => s.id);

  const chaptersQ = kx({ c: 'chapters' })
    .select([
      'c.id',
      kx.raw('c.series_id AS "seriesId"'),
      'c.title',
      'c.slug',
      kx.raw('c."order" AS "order"'),
      'c.status',
      kx.raw('c.published_at AS "publishedAt"'),
      kx.raw('c.created_at AS "createdAt"'),
      kx.raw('c.updated_at AS "updatedAt"'),
    ])
    .whereIn('c.series_id', seriesIds);

  if (onlyPublishedChapters) {
    chaptersQ.andWhere('c.status', 'published');
  }

  const chapterRows = await chaptersQ.orderBy([
    { column: 'c.series_id', order: 'asc' },
    { column: 'c."order"', order: 'asc' },
    { column: 'c.created_at', order: 'asc' },
  ]);

  // --- Group by seriesId (camelCase!) ---
  const bySeries = chapterRows.reduce((acc, ch) => {
    const key = ch.seriesId; // <-- important
    (acc[key] ||= []).push(ch);
    return acc;
  }, /** @type {Record<string, any[]>} */ ({}));

  // --- Merge ---
  const list = seriesRows.map((s) => {
    const chapters = bySeries[s.id] || [];
    return {
      ...s,
      chapter_count: chapters.length,
      chapters,
    };
  });

  return list;
};

export default {
  create,
  list,
  listTree,
};
