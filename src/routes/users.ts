import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { knexConfig } from '../database.js'
import { checkSessionIdExists } from '../middlewares/check-session-id-exists.js'

export async function usersRoutes(app: FastifyInstance) {
  app.get('/', async (request, response) => {
    const users = await knexConfig('users').select()

    return response.status(200).send({ users })
  })

  app.get(
    '/:id',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      const { sessionId } = request.cookies

      const getUserParamsSchema = z.object({
        id: z.uuid(),
      })

      const { id } = getUserParamsSchema.parse(request.params)

      const user = await knexConfig('users')
        .where({ id })
        .andWhere('session_id', sessionId)
        .first()

      if (!user) {
        return response.status(404).send({ error: 'User not found' })
      }

      return response.status(200).send({ user })
    },
  )

  app.post('/', async (request, response) => {
    try {
      const createUserBodySchema = z.object({
        name: z.string(),
        email: z.string(),
      })

      const { name, email } = createUserBodySchema.parse(request.body)

      let sessionId = request.cookies.sessionId

      if (!sessionId) {
        sessionId = randomUUID()

        response.cookie('sessionId', sessionId, {
          path: '/',
          maxAge: 60 * 60 * 24 * 7, // 7 days
        })
      }

      await knexConfig('users').insert({
        id: randomUUID(),
        session_id: sessionId,
        name,
        email,
      })

      return response.status(201).send()
    } catch (error) {
      console.error(error)
      return response.status(500).send()
    }
  })

  app.post(
    '/:id/foods',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      const { sessionId } = request.cookies

      const getUserParamsSchema = z.object({
        id: z.uuid(),
      })

      const { id } = getUserParamsSchema.parse(request.params)

      const user = await knexConfig('users')
        .where({ id })
        .andWhere('session_id', sessionId)
        .first()

      if (!user) {
        return response.status(404).send({ error: 'User not found' })
      }

      try {
        const createFoodBodySchema = z.object({
          name: z.string(),
          description: z.string(),
          date: z.string(),
          status: z.enum(['IN', 'OUT']),
        })

        const { name, description, date, status } = createFoodBodySchema.parse(
          request.body,
        )

        await knexConfig.transaction(async (trx) => {
          const food = await trx('foods')
            .insert({
              id: randomUUID(),
              name,
              description,
              date,
              status,
            })
            .returning('id')

          await trx('users_to_foods').insert({
            id: randomUUID(),
            user_id: user.id,
            food_id: food[0].id,
          })

          return response.status(201).send()
        })
      } catch (error) {
        console.error(error)
        return response.status(500).send()
      }
    },
  )

  app.get(
    '/:id/foods',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      const { sessionId } = request.cookies

      const getUserParamsSchema = z.object({
        id: z.uuid(),
      })

      const { id } = getUserParamsSchema.parse(request.params)

      const user = await knexConfig('users')
        .where({ id })
        .andWhere('session_id', sessionId)
        .first()

      if (!user) {
        return response.status(404).send({ error: 'User not found' })
      }

      const foods = await knexConfig('users_to_foods as uf')
        .join('users as u', 'u.id', 'uf.user_id')
        .join('foods as f', 'f.id', 'uf.food_id')
        .where('u.id', id)
        .select(
          'u.id as codigo do usuario',
          'u.name as usuario',
          'f.name as Alimento',
          'f.id as codigo do alimento',
          'f.description as descricao',
          'f.status',
        )

      return response.status(200).send({ foods })
    },
  )

  app.get(
    '/:id/foods/:foodId',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      const { sessionId } = request.cookies

      const getParamsSchema = z.object({
        id: z.uuid(),
        foodId: z.uuid(),
      })

      const { id, foodId } = getParamsSchema.parse(request.params)

      const user = await knexConfig('users')
        .where({ id })
        .andWhere('session_id', sessionId)
        .first()

      if (!user) {
        return response.status(404).send({ error: 'User not found' })
      }

      const food = await knexConfig('users_to_foods as uf')
        .join('users as u', 'u.id', 'uf.user_id')
        .join('foods as f', 'f.id', 'uf.food_id')
        .where('u.id', id)
        .andWhere('f.id', foodId)
        .select('u.name as usuario', 'f.name as Alimento')

      if (!food) {
        return response.status(404).send({ error: 'Food not found' })
      }

      return response.status(200).send({ food })
    },
  )

  app.put(
    '/:id/foods/:foodId',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      const { sessionId } = request.cookies

      const getParamsSchema = z.object({
        id: z.uuid(),
        foodId: z.uuid(),
      })

      const { id, foodId } = getParamsSchema.parse(request.params)

      const user = await knexConfig('users')
        .where({ id })
        .andWhere('session_id', sessionId)
        .first()

      if (!user) {
        return response.status(404).send({ error: 'User not found' })
      }

      const food = await knexConfig('foods as fo')
        .join('users_to_foods as uf', 'uf.food_id', 'fo.id')
        .where('uf.user_id', id)
        .andWhere('fo.id', foodId)
        .first()

      if (!food) {
        return response.status(404).send({ error: 'Food not found' })
      }

      try {
        const createFoodBodySchema = z.object({
          name: z.string(),
          description: z.string(),
          date: z.string(),
          status: z.enum(['IN', 'OUT']),
        })

        const { name, description, date, status } = createFoodBodySchema.parse(
          request.body,
        )

        await knexConfig.transaction(async (trx) => {
          await trx('foods').where('id', foodId).update({
            name,
            description,
            date,
            status,
          })
        })

        return response.status(200).send()
      } catch (error) {
        console.error(error)
        return response.status(500).send()
      }
    },
  )

  app.delete(
    '/:id/foods/:foodId',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      try {
        const { sessionId } = request.cookies

        const getParamsSchema = z.object({
          id: z.uuid(),
          foodId: z.uuid(),
        })

        const { id, foodId } = getParamsSchema.parse(request.params)

        const user = await knexConfig('users')
          .where({ id })
          .andWhere('session_id', sessionId)
          .first()

        if (!user) {
          return response.status(404).send({ error: 'User not found' })
        }

        const food = await knexConfig('foods as fo')
          .join('users_to_foods as uf', 'uf.food_id', 'fo.id')
          .where('uf.user_id', id)
          .andWhere('fo.id', foodId)
          .first()

        if (!food) {
          return response.status(404).send({ error: 'Food not found' })
        }

        await knexConfig('foods').where('id', foodId).delete()

        return response.status(200).send()
      } catch (error) {
        console.error(error)
        return response.status(500).send()
      }
    },
  )

  app.get(
    '/:id/foods/metrics',
    {
      preHandler: [checkSessionIdExists],
    },
    async (request, response) => {
      try {
        const { sessionId } = request.cookies

        const getParamsSchema = z.object({
          id: z.uuid(),
        })

        const { id } = getParamsSchema.parse(request.params)

        const user = await knexConfig('users')
          .where({ id })
          .andWhere('session_id', sessionId)
          .first()

        if (!user) {
          return response.status(404).send({ error: 'User not found' })
        }

        const foods = await knexConfig('foods as fo')
          .join('users_to_foods as uf', 'uf.food_id', 'fo.id')
          .where('uf.user_id', id)
          .select(
            knexConfig.raw('COUNT(*) as total_de_refeições'),
            knexConfig.raw(`
              SUM(CASE WHEN fo.status = 'IN' THEN 1 ELSE 0 END) as dentro_da_dieta
            `),
            knexConfig.raw(`
              SUM(CASE WHEN fo.status = 'OUT' THEN 1 ELSE 0 END) as fora_da_dieta
            `),
          )
          .first()

        return response.status(200).send({ foods })
      } catch (error) {
        console.error(error)
        return response.status(500).send()
      }
    },
  )
}
