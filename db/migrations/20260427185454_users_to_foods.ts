import type { Knex } from 'knex'
import { randomUUID } from 'node:crypto'

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('users_to_foods', function (table) {
    table.uuid('id').primary().defaultTo(randomUUID())
    table.uuid('user_id').notNullable()
    table.uuid('food_id').notNullable()
    table.foreign('user_id').references('users.id')
    table.foreign('food_id').references('foods.id')
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable()
  })
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('users_to_foods')
}
