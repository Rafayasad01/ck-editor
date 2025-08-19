/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('office_users', function (table) {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());
    table.string('fullname').notNullable();
    table.string('email').notNullable().unique();
    table.string('department').nullable();
    table.string('user_role').notNullable();
    table.string('password').notNullable();
    table.boolean('is_active').defaultTo(true).notNullable();
    table.timestamps(true, true);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('office_users');
}
