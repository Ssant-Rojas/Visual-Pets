import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import PrivateRoute from '../PrivateRoute'
import { AuthProvider } from '../../context/AuthContext'

// Helper para renderizar con router
function renderWithRouter(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </MemoryRouter>
  )
}

function setupLocalStorage(user) {
  if (user) {
    localStorage.setItem('token', 'test.token')
    localStorage.setItem('user', JSON.stringify(user))
  } else {
    localStorage.clear()
  }
}

describe('PrivateRoute', () => {

  beforeEach(() => localStorage.clear())

  it('debería redirigir a /login cuando no hay sesión activa', async () => {
    setupLocalStorage(null)

    renderWithRouter(
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/" element={
          <PrivateRoute><div>Protegido</div></PrivateRoute>
        } />
      </Routes>
    )

    expect(await screen.findByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('Protegido')).not.toBeInTheDocument()
  })

  it('debería renderizar el contenido cuando hay sesión activa', async () => {
    setupLocalStorage({ nombre: 'Test', email: 't@t.com', rol: 'EMPLEADO' })

    renderWithRouter(
      <Routes>
        <Route path="/" element={
          <PrivateRoute><div>Contenido Protegido</div></PrivateRoute>
        } />
      </Routes>
    )

    expect(await screen.findByText('Contenido Protegido')).toBeInTheDocument()
  })

  it('debería redirigir cuando requireAdmin=true y el usuario es EMPLEADO', async () => {
    setupLocalStorage({ nombre: 'Emp', email: 'e@t.com', rol: 'EMPLEADO' })

    renderWithRouter(
      <Routes>
        <Route path="/" element={<div>Home</div>} />
        <Route path="/admin" element={
          <PrivateRoute requireAdmin><div>Admin Panel</div></PrivateRoute>
        } />
      </Routes>,
      { initialEntries: ['/admin'] }
    )

    expect(await screen.findByText('Home')).toBeInTheDocument()
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument()
  })

  it('debería mostrar contenido de admin cuando requireAdmin=true y el usuario es ADMIN', async () => {
    setupLocalStorage({ nombre: 'Admin', email: 'a@t.com', rol: 'ADMIN' })

    renderWithRouter(
      <Routes>
        <Route path="/" element={
          <PrivateRoute requireAdmin><div>Admin Panel</div></PrivateRoute>
        } />
      </Routes>
    )

    expect(await screen.findByText('Admin Panel')).toBeInTheDocument()
  })
})
