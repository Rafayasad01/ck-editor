import knex from '#utils/knex';
import HTTP_STATUS from '#utils/http-status';
import { getChapterPaths } from '#utils/chapterFs';
import uploadFile from '#utils/uploadFile';

// Ensure chapter exists, return its id (or throw)
const ensureChapter = async (kx, chapterId) => {
  const ch = await kx('chapters').select('id').where({ id: chapterId }).first();
  if (!ch) {
    const err = new Error('Chapter not found');
    err.code = HTTP_STATUS.NOT_FOUND;
    throw err;
  }
  return ch.id;
};

const getOne = async (req, trx) => {
  const kx = trx || knex;
  const chapterId = req?.params?.chapterId;

  await ensureChapter(kx, chapterId);

  const row = await kx('chapter_contents')
    .select(
      'chapter_id',
      'editor_json',
      'word_count',
      'page_count',
      'content_url',
      'updated_at'
    )
    .where({ chapter_id: chapterId })
    .first();

  // If content row is somehow missing (shouldn’t, but be defensive)
  if (!row) {
    // create default and return
    const created = await kx('chapter_contents')
      .insert({
        id: kx.fn.uuid(),
        chapter_id: chapterId,
        editor_json: kx.raw(`'{}'::jsonb`),
        word_count: 0,
        page_count: 1,
      })
      .returning([
        'chapter_id',
        'editor_json',
        'word_count',
        'page_count',
        'updated_at',
      ]);
    return created[0];
  }

  return row;
};

const patch = async (req, trxOuter) => {
  const kx = trxOuter || knex;
  const chapterId = req?.params?.chapterId;

  await ensureChapter(kx, chapterId);

  const editor_json = req?.body?.editor_json ?? {};
  const word_count = Number.isFinite(req?.body?.word_count)
    ? Number(req.body.word_count)
    : 0;
  const page_count = Number.isFinite(req?.body?.page_count)
    ? Number(req.body.page_count)
    : 1;
  const last_edited_by = req?.body?.last_edited_by ?? null;
  const client_updated_at = req?.body?.client_updated_at
    ? new Date(req.body.client_updated_at)
    : null;

  // Optional optimistic concurrency
  if (client_updated_at) {
    const dbRow = await kx('chapter_contents')
      .select('updated_at')
      .where({ chapter_id: chapterId })
      .first();
    if (
      dbRow?.updated_at &&
      new Date(dbRow.updated_at).getTime() > client_updated_at.getTime()
    ) {
      const err = new Error('Content is stale. Please reload.');
      err.code = HTTP_STATUS.CONFLICT; // 409
      throw err;
    }
  }

  const rows = await kx('chapter_contents')
    .update({
      editor_json,
      word_count,
      page_count,
      last_edited_by,
      updated_at: kx.fn.now(),
    })
    .where({ chapter_id: chapterId })
    .returning(['updated_at']);

  // if no row existed, create it (defensive)
  if (!rows.length) {
    await kx('chapter_contents')
      .insert({
        id: kx.fn.uuid(),
        chapter_id: chapterId,
        editor_json,
        word_count,
        page_count,
        last_edited_by,
      })
      .returning(['updated_at']);
    // return created[0];
  }

  // 2) Write latest JSON to chapter folder (content.json)
  // const { dirRel, contentFilename } = await getChapterPaths(kx, chapterId);
  // const buf = Buffer.from(
  //   JSON.stringify(editor_json || { pages: [] }, null, 2)
  // );
  // const url = await uploadFile(buf, contentFilename, dirRel);

  // // 3) Ensure content_url is set (idempotent)
  // await kx('chapter_contents')
  //   .update({ content_url: url })
  //   .where({ chapter_id: chapterId });

  return { updated_at: rows[0]?.updated_at || new Date() };
};

export default { getOne, patch };
