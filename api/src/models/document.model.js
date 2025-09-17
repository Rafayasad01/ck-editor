import knex from '#utils/knex';
import path from 'node:path';
import fs from 'node:fs/promises';
import HTTP_STATUS from '#utils/http-status';
import { getChapterPaths } from '#utils/chapterFs';
import uploadFile from '#utils/uploadFile';
import { toSlug } from '#utils/slug';

function domainBase() {
  const PROTOCOL = process.env.PROTOCOL || 'http';
  const HOST = process.env.DOMAIN || 'localhost';
  const PORT = process.env.PORT ? `:${process.env.PORT}` : '';
  return `${PROTOCOL}://${HOST}${PORT}`;
}
const DOMAIN = domainBase();

function toPublicUrl(relPathFromCwd) {
  const webPath = relPathFromCwd.replace(/\\/g, '/');
  return webPath.startsWith('public/')
    ? `${DOMAIN}/${webPath}`
    : `${DOMAIN}/public/${webPath}`;
}

async function exists(absPath) {
  try {
    await fs.access(absPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Paginated list by series → chapters (+content_url, docx/pdf URLs if files exist).
 * Supports dept / seriesId filters.
 */
async function list(req) {
  const {
    dept = '',
    seriesId = '',
    page = 0,
    pageSize = 10,
  } = req?.query || {};

  // sanitize paging
  const p = Number.isFinite(+page) && +page >= 0 ? +page : 0;
  const sizeRaw = Number.isFinite(+pageSize) && +pageSize >= 1 ? +pageSize : 10;
  const limit = Math.min(Math.max(sizeRaw, 1), 100);
  const offset = p * limit;

  // base query (filter on dept and/or seriesId)
  const base = knex('series as s')
    .leftJoin('departments as d', 'd.id', 's.department_id')
    .modify((qb) => {
      if (seriesId) qb.where('s.id', seriesId);
      if (dept) qb.whereILike('d.name', `%${dept}%`);
    });

  // count
  const countRow = await base
    .clone()
    .clearSelect()
    .clearOrder()
    .count('* as count')
    .first();
  const total = Number(countRow?.count || 0);

  // page series
  const seriesRows = await base
    .clone()
    .clearSelect()
    .select(
      's.id',
      's.title',
      's.slug',
      knex.raw("COALESCE(d.name,'') as department_name")
    )
    .orderBy('s.title', 'asc')
    .limit(limit)
    .offset(offset);

  const seriesById = new Map(seriesRows.map((s) => [s.id, s]));
  const seriesIds = seriesRows.map((s) => s.id);

  // chapters for the paged series
  let chapters = [];
  if (seriesIds.length) {
    chapters = await knex('chapters as c')
      .leftJoin('chapter_contents as cc', 'cc.chapter_id', 'c.id')
      .select(
        'c.id as chapter_id',
        'c.title as chapter_title',
        'c.slug as chapter_slug',
        'c.series_id',
        'cc.content_url'
      )
      .whereIn('c.series_id', seriesIds)
      .orderBy([
        { column: 'c.series_id', order: 'asc' },
        { column: 'c.order', order: 'asc' },
      ]);
  }

  // shape result: chapters is an array of URL strings
  const list = seriesRows.map((s) => ({
    series_id: s.id,
    series_title: s.title,
    series_slug: s.slug,
    department_name: s.departmentName || '',
    chapters: [],
  }));
  const idx = new Map(list.map((s, i) => [s.series_id, i]));

  for (const ch of chapters) {
    const s = seriesById.get(ch.seriesId);

    if (!s) continue;

    // Build folder path directly (no DB query):
    const deptSlug = toSlug(s.departmentName || 'department');
    const seriesSlug = s.slug || toSlug(s.title || 'series');
    const chapterSlug = ch.chapterSlug || toSlug(ch.chapterTitle || 'chapter');

    const dirRel = path.join(
      'public',
      'uploads',
      'docs',
      deptSlug,
      seriesSlug,
      chapterSlug
    );
    const pdfRel = path.join(dirRel, 'document.pdf');
    const docxRel = path.join(dirRel, 'document.docx');
    const jsonRel = path.join(dirRel, 'content.json');

    const pdfAbs = path.resolve(pdfRel);
    const docxAbs = path.resolve(docxRel);
    const jsonAbs = path.resolve(jsonRel);

    // gather urls (dedup with a Set)
    const urls = new Set();
    if (await exists(pdfAbs)) urls.add(toPublicUrl(pdfRel));
    if (await exists(docxAbs)) urls.add(toPublicUrl(docxRel));

    // Fallback: if neither pdf/docx yet, but content.json exists
    if (!urls.size && (await exists(jsonAbs))) {
      urls.add(toPublicUrl(jsonRel));
    }

    // Optional: include DB content_url if present and not duplicating
    if (ch.contentUrl) urls.add(ch.contentUrl);

    if (urls.size) {
      const i = idx.get(ch.seriesId);
      if (i !== undefined) {
        list[i].chapters.push(...Array.from(urls));
      }
    }
  }

  return { total, page: p, pageSize: limit, list };
}

/**
 * Export a chapter to DOCX/PDF and store next to content.json
 */
async function exportChapter(req) {
  const chapterId = req?.params?.chapterId;
  if (!chapterId) {
    const err = new Error('chapterId is required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }

  const row = await knex('chapter_contents as cc')
    .select(
      'cc.editor_json',
      'c.title as chapter_title',
      's.title as series_title',
      's.id as series_id'
    )
    .innerJoin('chapters as c', 'c.id', 'cc.chapter_id')
    .innerJoin('series as s', 's.id', 'c.series_id')
    .where('cc.chapter_id', chapterId)
    .first();

  if (!row) {
    const err = new Error('Chapter content not found');
    err.code = HTTP_STATUS.NOT_FOUND;
    throw err;
  }

  const editor_json = row.editor_json || { pages: [] };
  const pages = Array.isArray(editor_json.pages) ? editor_json.pages : [];
  const pageHtml = pages
    .map((p) => (typeof p === 'string' ? p : String(p.html ?? '')))
    .join('<div style="page-break-after: always;"></div>');

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  body{font-family:Arial,Helvetica,sans-serif;}
  img{max-width:100%;}
  h1,h2,h3,p,ul,ol{page-break-inside:avoid;}
  ${req?.body?.html_css || ''}
</style>
</head><body>${pageHtml}</body></html>`;

  const { dirRel } = await getChapterPaths(knex, chapterId);

  const fmt = (req?.body?.format || 'both').toLowerCase();
  const doDocx = fmt === 'both' || fmt === 'docx';
  const doPdf = fmt === 'both' || fmt === 'pdf';

  let docx_url = null;
  let pdf_url = null;

  if (doDocx) {
    const { default: htmlToDocx } = await import('html-to-docx');
    const docxBuffer = await htmlToDocx(html, null, {
      table: { row: { cantSplit: true } },
      footer: true,
      pageNumber: true,
    });
    docx_url = await uploadFile(docxBuffer, 'document.docx', dirRel);
  }

  if (doPdf) {
    const puppeteer = (await import('puppeteer')).default;
    const browser = await puppeteer.launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
      });
      pdf_url = await uploadFile(pdfBuffer, 'document.pdf', dirRel);
    } finally {
      await browser.close().catch(() => {});
    }
  }

  return { docx_url, pdf_url };
}

export default { list, exportChapter };
