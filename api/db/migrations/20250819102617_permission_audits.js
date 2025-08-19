/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('permission_audits', function (table) {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());
    table
      .uuid('admin_user_id')
      .notNullable()
      .references('id')
      .inTable('office_users')
      .onDelete('CASCADE');

    // Target user affected by the action
    table
      .uuid('user_id')
      .notNullable()
      .references('id')
      .inTable('office_users')
      .onDelete('CASCADE');
    table.string('module_key').notNullable(); // e.g. "learning_and_development"
    table.string('action').notNullable(); // e.g. "create", "update", "visible"
    table.string('event').notNullable(); // e.g. "GRANTED", "REVOKED", "REQUESTED", "APPROVED", "REJECTED"
    table.text('comment'); // Optional admin/system notes
    table.timestamps(true, true);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('permission_audits');
}
