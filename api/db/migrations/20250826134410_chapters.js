/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('chapters', (table) => {
    table.uuid('id').primary().defaultTo(knex.fn.uuid());

    table
      .uuid('series_id')
      .notNullable()
      .references('id')
      .inTable('series')
      .onDelete('CASCADE');

    table.string('title', 256).notNullable();
    table.string('slug', 256).notNullable(); // unique within series
    table.integer('order').notNullable().defaultTo(1); // position within series

    table
      .enu('status', ['draft', 'published'], {
        useNative: true,
        enumName: 'chapter_status',
      })
      .notNullable()
      .defaultTo('draft');

    table.string('cover_thumb_url', 1024);
    table.timestamp('published_at', { useTz: true });

    table.timestamps(true, true);

    table.unique(['series_id', 'slug']);
    table.index(['series_id', 'order']);
    table.index(['series_id', 'status']);
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  // Drop table first, then enum type
  await knex.schema.dropTable('chapters');
  await knex.raw('DROP TYPE IF EXISTS chapter_status');
}
