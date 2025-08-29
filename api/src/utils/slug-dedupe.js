/**
 * Ensure a slug is unique within a parent scope by appending -2, -3, ...
 * @param {import('knex').Knex} knex
 * @param {string} table       e.g., 'series' | 'chapters'
 * @param {string} parentKey   e.g., 'department_id' | 'series_id'
 * @param {string} parentId
 * @param {string} baseSlug    already slugified
 * @param {string=} excludeId  when updating, ignore this id
 * @returns {Promise<string>}
 */
export async function ensureUniqueSlug(
  knex,
  table,
  parentKey,
  parentId,
  baseSlug,
  excludeId
) {
  const rows = await knex(table)
    .select('slug')
    .where(parentKey, parentId)
    .modify((qb) => {
      if (excludeId) qb.andWhereNot('id', excludeId);
    })
    .andWhere(function () {
      this.where('slug', baseSlug).orWhere('slug', 'like', `${baseSlug}-%`);
    });

  if (!rows.length) return baseSlug;

  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(baseSlug)) return baseSlug;

  let n = 2;
  while (taken.has(`${baseSlug}-${n}`)) n++;
  return `${baseSlug}-${n}`;
}
