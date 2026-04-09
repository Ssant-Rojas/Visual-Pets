import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Sidebar from '../Sidebar'
import { AuthProvider } from '../../context/AuthContext'

function renderSidebar(userRole = 'EMPLEADO') {
  localStorage.setItem('token', 'tok')
  localStorage.setItem('user', JSON.stringify({
    id: 1, nombre: 'Test User', email: 't@t.com', rol: userRole
  }))

  return render(
    <MemoryRouter>
      <AuthProvider>
        <Sidebar />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Sidebar', () => {

  beforeEach(() => localStorage.clear())

  // ─── Navegación común ────────────────────────────────────────────────

  it('debería renderizar los links de navegación comunes', async () => {
    renderSidebar('EMPLEADO')
    expect(await screen.findByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Citas')).toBeInTheDocument()
    expect(screen.getByText('Mascotas')).toBeInTheDocument()
    expect(screen.getByText('Dueños')).toBeInTheDocument()
    expect(screen.getByText('Historial')).toBeInTheDocument()
  })

  it('debería mostrar el nombre del usuario logueado', async () => {
    renderSidebar('EMPLEADO')
    expect(await screen.findByText('Test User')).toBeInTheDocument()
  })

  it('debería mostrar el rol del usuario', async () => {
    renderSidebar('EMPLEADO')
    expect(await screen.findByText('EMPLEADO')).toBeInTheDocument()
  })

  // ─── ADMIN — sección exclusiva ───────────────────────────────────────

  it('ADMIN debería ver la sección Administración con link a Usuarios', async () => {
    renderSidebar('ADMIN')
    expect(await screen.findByText('Usuarios')).toBeInTheDocument()
    expect(screen.getByText('Administración')).toBeInTheDocument()
  })

  it('EMPLEADO NO debería ver el link de Usuarios', async () => {
    renderSidebar('EMPLEADO')
    // Esperar que el sidebar cargue
    await screen.findByText('Dashboard')
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument()
  })

  // ─── Logout ──────────────────────────────────────────────────────────

  it('debería limpiar sesión al hacer click en Cerrar sesión', async () => {
    renderSidebar('ADMIN')
    const logoutBtn = await screen.findByText(/Cerrar sesión/i)
    fireEvent.click(logoutBtn)
    expect(localStorage.getItem('token')).toBeNull()
  })
})
