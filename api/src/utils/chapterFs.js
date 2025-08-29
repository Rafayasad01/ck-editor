// utils/chapterFs.js
import path from 'node:path';

// simple slugger
export const toSlug = (s = '') =>
  s
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export async function getChapterPaths(kx, chapterId) {
  // Pull what we need. Adjust these joins/columns to your schema.
  const row = await kx('chapters as c')
    .join('series as s', 's.id', 'c.series_id')
    // If you do have a departments table, keep the join. Otherwise it's harmless due to leftJoin.
    .leftJoin('departments as d', 'd.id', 's.department_id')
    .select(
      'c.id as chapter_id',
      'c.title as chapter_title',
      'c.slug as chapter_slug',
      's.title as series_title',
      's.slug as series_slug',
      // try a few possible department columns, fallback later:
      's.department_name as s_department_name',
      's.dept as s_dept',
      'd.name as d_name'
    )
    .where('c.id', chapterId)
    .first();

  if (!row) {
    throw new Error(`Chapter not found for id ${chapterId}`);
  }

  // Prefer explicit slug fields; fallback to slugified titles.
  const chapterSlug =
    row.chapter_slug || toSlug(row.chapter_title || 'chapter');
  const seriesSlug = row.series_slug || toSlug(row.series_title || 'series');

  // Derive department: departments.name -> series.department_name -> series.dept -> "general"
  const deptName =
    row.d_name || row.s_department_name || row.s_dept || 'general';
  const deptSlug = toSlug(deptName);

  // POSIX paths so URLs look nice even on Windows
  const dirRel = path.posix.join(
    'public',
    'uploads',
    'docs',
    deptSlug,
    seriesSlug,
    chapterSlug
  );

  const imagesDirRel = path.posix.join(dirRel, 'images');
  const contentFilename = 'content.json';

  return {
    deptName,
    seriesTitle: row.series_title,
    chapterTitle: row.chapter_title,
    dirRel, // public/uploads/docs/<dept>/<series>/<chapter>
    imagesDirRel, // public/uploads/docs/<dept>/<series>/<chapter>/images
    contentFilename, // content.json
  };
}
