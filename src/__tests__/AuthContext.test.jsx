import { render, screen, act } from '@testing-library/react'
import { AuthProvider, useAuth } from '../context/AuthContext'

// Componente auxiliar para testear el contexto
function AuthConsumer() {
  const { user, token, isAdmin, loading } = useAuth()
  if (loading) return <div>Cargando...</div>
  return (
    <div>
      <span data-testid="user">{user ? user.nombre : 'no-user'}</span>
      <span data-testid="token">{token || 'no-token'}</span>
      <span data-testid="isAdmin">{String(isAdmin())}</span>
    </div>
  )
}

function AuthActions() {
  const { login, logout, user } = useAuth()
  return (
    <div>
      <span data-testid="user">{user ? user.email : 'none'}</span>
      <button onClick={() => login({
        token: 'test.jwt.token', id: 1, nombre: 'Admin', email: 'admin@test.com', rol: 'ADMIN'
      })}>
        Login
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  )
}

describe('AuthContext', () => {

  beforeEach(() => {
    localStorage.clear()
  })

  // ─── Estado inicial ──────────────────────────────────────────────────

  it('debería iniciar sin usuario ni token', async () => {
    render(<AuthProvider><AuthConsumer /></AuthProvider>)
    // Esperar a que loading=false
    expect(await screen.findByTestId('user')).toHaveTextContent('no-user')
    expect(screen.getByTestId('token')).toHaveTextContent('no-token')
  })

  it('isAdmin() debería retornar false cuando no hay usuario', async () => {
    render(<AuthProvider><AuthConsumer /></AuthProvider>)
    expect(await screen.findByTestId('isAdmin')).toHaveTextContent('false')
  })

  // ─── Login ───────────────────────────────────────────────────────────

  it('login() debería guardar usuario y token en estado y localStorage', async () => {
    const { findByTestId, getByText } = render(<AuthProvider><AuthActions /></AuthProvider>)

    expect(await findByTestId('user')).toHaveTextContent('none')

    act(() => { getByText('Login').click() })

    expect(screen.getByTestId('user')).toHaveTextContent('admin@test.com')
    expect(localStorage.getItem('token')).toBe('test.jwt.token')
    expect(JSON.parse(localStorage.getItem('user'))).toMatchObject({ email: 'admin@test.com' })
  })

  // ─── Logout ──────────────────────────────────────────────────────────

  it('logout() debería limpiar estado y localStorage', async () => {
    localStorage.setItem('token', 'old.token')
    localStorage.setItem('user', JSON.stringify({ nombre: 'Old', email: 'old@test.com', rol: 'EMPLEADO' }))

    const { findByTestId, getByText } = render(<AuthProvider><AuthActions /></AuthProvider>)
    // Esperar que cargue desde localStorage
    expect(await findByTestId('user')).toHaveTextContent('old@test.com')

    act(() => { getByText('Logout').click() })

    expect(screen.getByTestId('user')).toHaveTextContent('none')
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
  })

  // ─── Persistencia ────────────────────────────────────────────────────

  it('debería restaurar sesión desde localStorage al montar', async () => {
    localStorage.setItem('token', 'persisted.token')
    localStorage.setItem('user', JSON.stringify({ nombre: 'Persisted', email: 'p@test.com', rol: 'ADMIN' }))

    render(<AuthProvider><AuthConsumer /></AuthProvider>)

    expect(await screen.findByTestId('user')).toHaveTextContent('Persisted')
    expect(screen.getByTestId('token')).toHaveTextContent('persisted.token')
  })

  // ─── isAdmin() ───────────────────────────────────────────────────────

  it('isAdmin() debería retornar true para usuarios ADMIN', async () => {
    localStorage.setItem('token', 'tok')
    localStorage.setItem('user', JSON.stringify({ nombre: 'A', email: 'a@t.com', rol: 'ADMIN' }))

    render(<AuthProvider><AuthConsumer /></AuthProvider>)
    expect(await screen.findByTestId('isAdmin')).toHaveTextContent('true')
  })

  it('isAdmin() debería retornar false para usuarios EMPLEADO', async () => {
    localStorage.setItem('token', 'tok')
    localStorage.setItem('user', JSON.stringify({ nombre: 'E', email: 'e@t.com', rol: 'EMPLEADO' }))

    render(<AuthProvider><AuthConsumer /></AuthProvider>)
    expect(await screen.findByTestId('isAdmin')).toHaveTextContent('false')
  })
})
