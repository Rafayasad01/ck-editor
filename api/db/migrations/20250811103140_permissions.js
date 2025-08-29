/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('permissions', function (table) {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());
    table.uuid('user_id');
    table.foreign('user_id').references('office_users.id');
    table.uuid('profile_id');
    table.foreign('profile_id').references('profile_activities.id');
    table.timestamp('access_time');
    table.boolean('is_active').notNullable().defaultTo(true);
    table.unique(['user_id', 'profile_id']);
    table.timestamps(true, true);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('permissions');
}
