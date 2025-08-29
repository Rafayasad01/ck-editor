import knex from 'knex';
import knexConfig from '#configs/knex.config';

import path from 'path';
import dotenv from 'dotenv';

dotenv.config({
  path: path.resolve(`.env.${process.env.NODE_ENV}`),
});

/** @type {import('knex').Knex} */
export default knex(
  knexConfig({
    DB_HOST: process.env.DB_HOST,
    DB_PORT: process.env.DB_PORT,
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
    DATABASE: process.env.DATABASE,
  })
);

export function knexifyIlike(column) {
  // For Postgres use ILIKE, otherwise fallback to lower(col) like lower(?)
  const client = knex?.client?.config?.client || '';
  if (client.includes('pg')) {
    return knex.raw('?? ILIKE ?', [column, knex.raw('??', column)]).client
      .config.client
      ? knex.raw('??', [column]) // never used directly, see below
      : column;
  }
  // generic fallback: use lower()
  return knex.raw(`LOWER(${column})`);
}
