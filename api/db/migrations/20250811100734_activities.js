/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('activities', function (table) {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());
    table.uuid('activity_parent');
    table.string('name').notNullable().unique();
    table.string('desc');
    table.text('action');
    table.smallint('permission_sequence');
    table.boolean('show_on_menu').defaultTo(false);
    table.boolean('is_active').defaultTo(false).notNullable();
    table.timestamps(true, true);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('activities');
}
