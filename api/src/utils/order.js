/**
 * Compute next order number within a parent scope.
 * @param {import('knex').Knex} knex
 * @param {string} table
 * @param {string} parentKey
 * @param {string} parentId
 * @returns {Promise<number>}
 */
export async function getNextOrder(knex, table, parentKey, parentId) {
  const row = await knex(table)
    .where({ [parentKey]: parentId })
    .max({ max: 'order' })
    .first();
  const max = row && row.max ? Number(row.max) : 0;
  return max + 1;
}
