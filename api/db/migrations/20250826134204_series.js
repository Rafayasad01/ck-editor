/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('series', (table) => {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());

    table
      .uuid('department_id')
      .notNullable()
      .references('id')
      .inTable('departments')
      .onDelete('CASCADE');

    table.string('title', 256).notNullable();
    table.string('slug', 256).notNullable(); // unique within department
    table.integer('order').notNullable().defaultTo(1); // position within department
    table.text('description');
    table.boolean('is_active').notNullable().defaultTo(true);

    table.timestamps(true, true);

    table.unique(['department_id', 'slug']);
    table.index(['department_id', 'order']);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('series');
}
