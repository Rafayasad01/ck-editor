/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  return knex.schema.createTable('chapter_contents', (table) => {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());

    table
      .uuid('chapter_id')
      .notNullable()
      .references('id')
      .inTable('chapters')
      .onDelete('CASCADE')
      .unique(); // 1:1 with chapters
    table.text('content_url').nullable().defaultTo('');
    table.jsonb('editor_json').notNullable().defaultTo('{}'); // raw editor state
    table.integer('word_count').notNullable().defaultTo(0);
    table.integer('page_count').notNullable().defaultTo(1);
    table.uuid('last_edited_by'); // optional FK to users table later

    table.timestamps(true, true);

    table.index(['chapter_id']);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  return knex.schema.dropTable('chapter_contents');
}
