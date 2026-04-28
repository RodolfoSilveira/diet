import { beforeAll, afterAll, describe, it, expect, beforeEach } from 'vitest'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { app } from '../src/app.js'

describe('users routes', () => {
  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  beforeEach(() => {
    execSync('npm run knex migrate:rollback --all')
    execSync('npm run knex migrate:latest')
  })

  it('should be able to create a new user', async () => {
    const response = await request(app.server)
      .post('/users')
      .send({
        name: 'João',
        email: 'joao.contato@teste.com',
      })
      .expect(201)

    console.log(response.body)
  })

  it('should be able to list users', async () => {
    await request(app.server).post('/users').send({
      name: 'João',
      email: 'joao.contato@teste.com',
    })

    const getUserResponse = await request(app.server).get('/users').expect(200)

    expect(getUserResponse.body.users).toEqual([
      expect.objectContaining({
        name: 'João',
        email: 'joao.contato@teste.com',
      }),
    ])
  })

  it('should be able to get one user', async () => {
    const createUserResponse = await request(app.server).post('/users').send({
      name: 'João',
      email: 'joao.contato@teste.com',
    })

    const cookies = createUserResponse.get('set-cookie')

    const getUsersResponse = await request(app.server).get('/users').expect(200)

    await request(app.server)
      .get(`/users/${getUsersResponse.body.users[0].id}`)
      .set('Cookie', cookies)
      .expect(200)
  })

  it('should be able create food', async () => {
    const createUserResponse = await request(app.server).post('/users').send({
      name: 'João',
      email: 'joao.contato@teste.com',
    })

    const cookies = createUserResponse.get('set-cookie')

    const getUsersResponse = await request(app.server).get('/users')

    await request(app.server)
      .post(`/users/${getUsersResponse.body.users[0].id}/foods`)
      .set('Cookie', cookies)
      .send({
        name: 'corona',
        description: 'alcool',
        date: '2026-04-27 18:52:00',
        status: 'OUT',
      })
      .expect(201)
  })

  it('should be able list food', async () => {
    const createUserResponse = await request(app.server).post('/users').send({
      name: 'João',
      email: 'joao.contato@teste.com',
    })

    const cookies = createUserResponse.get('set-cookie')

    const getUsersResponse = await request(app.server).get('/users')

    await request(app.server)
      .get(`/users/${getUsersResponse.body.users[0].id}/foods`)
      .set('Cookie', cookies)
      .expect(200)
  })
})
