import MockAdapter from 'axios-mock-adapter'
import api from '../api'

/**
 * Tests para el interceptor de Axios en api.js.
 * Valida que el token se adjunta automáticamente y que
 * los errores 401 limpian la sesión.
 */

const axiosMock = new MockAdapter(api)

describe('api.js — Axios interceptors', () => {

  beforeEach(() => {
    axiosMock.reset()
    localStorage.clear()
  })

  it('debería adjuntar el token JWT en el header Authorization si existe', async () => {
    localStorage.setItem('token', 'my.jwt.token')

    axiosMock.onGet('/test').reply(200, { ok: true })
    await api.get('/test')

    const sentHeaders = axiosMock.history.get[0].headers
    expect(sentHeaders['Authorization']).toBe('Bearer my.jwt.token')
  })

  it('debería hacer request sin Authorization si no hay token listo', async () => {
    axiosMock.onGet('/test').reply(200, {})
    await api.get('/test')

    const sentHeaders = axiosMock.history.get[0].headers
    expect(sentHeaders['Authorization']).toBeUndefined()
  })

  it('debería limpiar localStorage al recibir error 401', async () => {
    localStorage.setItem('token', 'expired.token')
    localStorage.setItem('user', JSON.stringify({ nombre: 'Test' }))

    axiosMock.onGet('/protected').reply(401, { message: 'Unauthorized' })

    delete window.location
    window.location = { href: '' }

    await expect(api.get('/protected')).rejects.toBeDefined()

    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
  })
})
