// utils/chapterFs.js
import path from 'node:path';
import knex from '#utils/knex';
import { toSlug } from '#utils/slug';

// tiny helper: pick the first defined prop variant (handles snake_case/camelCase)
function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return undefined;
}

function shortId(val, prefix) {
  // never produce "-undefine"
  if (!val) return prefix; // e.g. "series" or "chapter"
  const cleaned = String(val).replace(/[^a-zA-Z0-9]/g, '');
  const short = cleaned.slice(0, 8) || Date.now().toString(36);
  return `${prefix}-${short}`;
}

/**
 * Builds chapter filesystem paths:
 *   base:  public/uploads/docs/<dept>/<series>/<chapter>
 *   images: .../images
 *   content.json in base
 */
export async function getChapterPaths(kxOrTx, chapterId) {
  const kx = kxOrTx || knex;

  const row = await kx('chapters as c')
    .join('series as s', 's.id', 'c.series_id')
    .leftJoin('departments as d', 'd.id', 's.department_id')
    .select(
      'c.id as chapter_id',
      'c.title as chapter_title',
      'c.slug as chapter_slug',
      's.id as series_id',
      's.title as series_title',
      's.slug as series_slug',
      // department display text (fallback "department")
      kx.raw('COALESCE(d.name, ?) as dept_text', ['department'])
    )
    .where('c.id', chapterId)
    .first();

  if (!row) {
    const err = new Error('Chapter not found for paths');
    err.code = 404;
    throw err;
  }

  // read variants (handles any snakeCase → camelCase mappers)
  const deptText = pick(row, 'dept_text', 'deptText') || 'department';

  const seriesSlug = pick(row, 'series_slug', 'seriesSlug');
  const seriesTitle = pick(row, 'series_title', 'seriesTitle');
  const seriesId = pick(row, 'series_id', 'seriesId');

  const chapterSlug = pick(row, 'chapter_slug', 'chapterSlug');
  const chapterTitle = pick(row, 'chapter_title', 'chapterTitle');
  const chapterIdVal = pick(row, 'chapter_id', 'chapterId'); // may differ if mappers

  // Build safe path segments
  const deptSeg = toSlug(String(deptText || 'department'));

  const seriesSeg =
    toSlug(String(seriesSlug || seriesTitle || '')) ||
    shortId(seriesId, 'series');

  const chapterSeg =
    toSlug(String(chapterSlug || chapterTitle || '')) ||
    shortId(chapterIdVal, 'chapter');

  // Use posix so URLs are forward-slash on all OS
  const baseRel = path.posix.join(
    'public/uploads/docs',
    deptSeg,
    seriesSeg,
    chapterSeg
  );
  const imagesRel = path.posix.join(baseRel, 'images');
  const contentFilename = 'content.json';
  const contentRel = path.posix.join(baseRel, contentFilename);

  return { dirRel: baseRel, imagesRel, contentFilename, contentRel };
}

export async function getChapterPathss(kx, chapterId) {
  if (!chapterId) throw new Error('chapterId is required');

  const row = await kx('chapters as c')
    .innerJoin('series as s', 's.id', 'c.series_id')
    .leftJoin('departments as d', 'd.id', 's.department_id')
    .select(
      'c.slug as chapter_slug',
      'c.title as chapter_title',
      's.slug as series_slug',
      's.title as series_title',
      knex.raw("COALESCE(d.name, '') as dept_text")
    )
    .where('c.id', chapterId)
    .first();

  if (!row) throw new Error('Chapter not found');

  const deptSlug = toSlug(row.dept_text || 'department');
  const seriesSlug = row.series_slug || toSlug(row.series_title || 'series');
  const chapterSlug =
    row.chapter_slug || toSlug(row.chapter_title || 'chapter');

  const dirRel = path.join(
    'public',
    'uploads',
    'docs',
    deptSlug,
    seriesSlug,
    chapterSlug
  );
  const contentFilename = 'content.json';
  return { dirRel, contentFilename };
}
