/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('profile_activities', function (table) {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());
    table.string('name').notNullable().unique();
    table.specificType('act_ids', 'uuid[]').notNullable().defaultTo('{}');
    table.boolean('is_active').defaultTo(false).notNullable();
    table.timestamps(true, true);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('profile_activities');
}
