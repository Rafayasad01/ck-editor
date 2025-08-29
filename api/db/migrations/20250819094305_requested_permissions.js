/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('requested_permissions', function (table) {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());
    table
      .uuid('user_id')
      .notNullable()
      .references('id')
      .inTable('office_users')
      .onDelete('CASCADE');
    table.uuid('profile_id');
    table.foreign('profile_id').references('profile_activities.id');
    table.string('module_key').notNullable(); // e.g. 'learning_and_development', 'marketing_content', 'chat_bot'
    table.string('requested_mode').notNullable(); // 'View' | 'View/Create' | 'View/Create/Update'
    table.string('status').notNullable().defaultTo('PENDING'); // 'PENDING' | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED'
    table
      .uuid('resolved_by')
      .nullable()
      .references('id')
      .inTable('office_users')
      .onDelete('SET NULL');

    table.timestamp('resolved_at');
    table.text('admin_comment');
    table.boolean('is_active').defaultTo(true).notNullable();
    table.timestamps(true, true);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('requested_permissions');
}
