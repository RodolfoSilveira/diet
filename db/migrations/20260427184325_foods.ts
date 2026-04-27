import type { Knex } from 'knex'
import { randomUUID } from 'node:crypto'

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('foods', function (table) {
    table.uuid('id').primary().defaultTo(randomUUID())
    table.string('name', 255).notNullable()
    table.string('description', 255)
    table.dateTime('date').notNullable()
    table.string('status', 255).notNullable()
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
  })
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('foods')
}
