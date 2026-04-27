// eslint-disable-next-line
import { Knex } from 'knex'

declare module 'knex/types/tables' {
  export interface Tables {
    users: {
      id: string
      session_id?: string
      name: string
      email: string
      created_at: string
    }
    foods: {
      id: string
      name: string
      description?: string
      date: string
      status: string
      created_at: string
    }
    users_to_foods: {
      id: string
      user_id: string
      food_id: string
      created_at: string
    }
  }
}
