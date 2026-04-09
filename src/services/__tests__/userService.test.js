import MockAdapter from 'axios-mock-adapter'
import api from '../api'
import { userService } from '../userService'

const axiosMock = new MockAdapter(api)

const USERS = [
  { id: 1, nombre: 'Admin', email: 'a@a.com', rol: 'ADMIN', active: true },
  { id: 2, nombre: 'Emp', email: 'e@e.com', rol: 'EMPLEADO', active: false },
]

describe('userService', () => {

  beforeEach(() => axiosMock.reset())

  // ─── getAll ──────────────────────────────────────────────────────────

  describe('getAll()', () => {
    it('debería retornar todos los usuarios cuando activeOnly no se pasa', async () => {
      axiosMock.onGet('/api/users').reply(200, USERS)
      const result = await userService.getAll()
      expect(result).toEqual(USERS)
      expect(axiosMock.history.get[0].url).toBe('/users')
    })

    it('debería enviar param activeOnly=true cuando se pasa true', async () => {
      axiosMock.onGet('/api/users').reply(200, [USERS[0]])
      const result = await userService.getAll(true)
      expect(axiosMock.history.get[0].params).toEqual({ activeOnly: true })
      expect(result).toHaveLength(1)
    })
  })

  // ─── create ──────────────────────────────────────────────────────────

  describe('create()', () => {
    it('debería hacer POST con los datos del usuario', async () => {
      const newUser = { nombre: 'Nuevo', email: 'nuevo@test.com', password: 'pass', rol: 'EMPLEADO' }
      axiosMock.onPost('/api/users').reply(201, { id: 10, ...newUser, active: true })

      const result = await userService.create(newUser)

      expect(axiosMock.history.post[0].url).toBe('/users')
      expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject(newUser)
      expect(result.id).toBe(10)
    })
  })

  // ─── deactivate ──────────────────────────────────────────────────────

  describe('deactivate()', () => {
    it('debería hacer DELETE al endpoint correcto', async () => {
      axiosMock.onDelete('/api/users/5').reply(200, { message: 'Desactivado' })

      const result = await userService.deactivate(5)

      expect(axiosMock.history.delete[0].url).toBe('/users/5')
      expect(result.message).toContain('Desactivado')
    })

    it('debería propagar el error 400 (BusinessException)', async () => {
      axiosMock.onDelete('/api/users/1').reply(400, { message: 'No puedes desactivarte a ti mismo' })

      await expect(userService.deactivate(1)).rejects.toMatchObject({
        response: { status: 400 }
      })
    })
  })

  // ─── reactivate ──────────────────────────────────────────────────────

  describe('reactivate()', () => {
    it('debería hacer PATCH al endpoint correcto', async () => {
      axiosMock.onPatch('/api/users/3/reactivate').reply(200, { message: 'Reactivado' })

      const result = await userService.reactivate(3)

      expect(axiosMock.history.patch[0].url).toBe('/users/3/reactivate')
      expect(result.message).toContain('Reactivado')
    })
  })

  // ─── update ──────────────────────────────────────────────────────────

  describe('update()', () => {
    it('debería hacer PUT con los datos actualizados', async () => {
      const updated = { nombre: 'Actualizado', rol: 'ADMIN' }
      axiosMock.onPut('/api/users/2').reply(200, { id: 2, ...updated, active: true })

      const result = await userService.update(2, updated)

      expect(axiosMock.history.put[0].url).toBe('/users/2')
      expect(result.nombre).toBe('Actualizado')
    })
  })

  // ─── Manejo de errores HTTP ───────────────────────────────────────────

  describe('manejo de errores HTTP', () => {
    it('debería propagar error 403 de EMPLEADO accediendo a /users', async () => {
      axiosMock.onGet('/api/users').reply(403, { message: 'Forbidden' })

      await expect(userService.getAll()).rejects.toMatchObject({
        response: { status: 403 }
      })
    })

    it('debería propagar error 500 del servidor', async () => {
      axiosMock.onGet('/api/users').reply(500, { message: 'Internal Server Error' })

      await expect(userService.getAll()).rejects.toMatchObject({
        response: { status: 500 }
      })
    })
  })
})
