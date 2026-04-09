import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MockAdapter from 'axios-mock-adapter'
import api from '../../services/api'
import UsersPage from '../UsersPage'
import { AuthProvider } from '../../context/AuthContext'
import toast from 'react-hot-toast'

jest.mock('react-hot-toast')

const axiosMock = new MockAdapter(api)

const MOCK_USERS = [
  { id: 1, nombre: 'Admin Sistema', email: 'admin@test.com', rol: 'ADMIN', active: true, createdAt: '2024-01-01T00:00:00' },
  { id: 2, nombre: 'Juan Empleado', email: 'juan@test.com', rol: 'EMPLEADO', active: true, createdAt: '2024-01-02T00:00:00' },
  { id: 3, nombre: 'Usuario Inactivo', email: 'inactivo@test.com', rol: 'EMPLEADO', active: false, createdAt: '2024-01-03T00:00:00' },
]

function renderUsersPage(userEmail = 'admin@test.com') {
  localStorage.setItem('token', 'admin.token')
  localStorage.setItem('user', JSON.stringify({ id: 1, nombre: 'Admin Sistema', email: userEmail, rol: 'ADMIN' }))

  return render(
    <MemoryRouter>
      <AuthProvider>
        <UsersPage />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('UsersPage — Gestión de Usuarios (ADMIN)', () => {

  beforeEach(() => {
    axiosMock.reset()
    jest.clearAllMocks()
    localStorage.clear()
  })

  // ─── Listado ─────────────────────────────────────────────────────────

  it('debería mostrar la lista de usuarios activos al cargar', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS.filter(u => u.active))
    renderUsersPage()

    expect(await screen.findByText('Admin Sistema')).toBeInTheDocument()
    expect(screen.getByText('Juan Empleado')).toBeInTheDocument()
    expect(screen.queryByText('Usuario Inactivo')).not.toBeInTheDocument()
  })

  it('debería mostrar badges de estado Activo/Inactivo', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS)
    renderUsersPage()

    await screen.findByText('Admin Sistema')
    const activeBadges = screen.getAllByText('Activo')
    expect(activeBadges.length).toBeGreaterThanOrEqual(2)
  })

  it('debería mostrar "Tú" junto al usuario logueado', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS.filter(u => u.active))
    renderUsersPage('admin@test.com')

    await screen.findByText('Admin Sistema')
    expect(screen.getByText('Tú')).toBeInTheDocument()
  })

  // ─── Modal de creación ───────────────────────────────────────────────

  it('debería abrir el modal al hacer click en "+ Nuevo usuario"', async () => {
    axiosMock.onGet('/api/users').reply(200, [])
    renderUsersPage()
    await screen.findByText('Gestión de Usuarios')

    fireEvent.click(screen.getByText('+ Nuevo usuario'))
    expect(screen.getByRole('heading', { name: 'Crear usuario' })).toBeInTheDocument()
  })

  it('debería crear usuario y mostrar toast.success', async () => {
    axiosMock.onGet('/api/users').reply(200, [])
    axiosMock.onPost('/api/users').reply(201, {
      id: 10, nombre: 'Nuevo Emp', email: 'nuevo@test.com', rol: 'EMPLEADO', active: true
    })
    renderUsersPage()
    await screen.findByText('Gestión de Usuarios')

    fireEvent.click(screen.getByText('+ Nuevo usuario'))

    await userEvent.type(screen.getByLabelText(/nombre completo/i), 'Nuevo Emp')
    await userEvent.type(screen.getByLabelText(/email/i), 'nuevo@test.com')
    await userEvent.type(screen.getByLabelText(/contraseña/i), 'Pass123!')

    fireEvent.click(screen.getByRole('button', { name: /crear usuario/i }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('creado'))
    })
  })

  // ─── Soft Delete — Modal de confirmación ─────────────────────────────

  it('debería mostrar modal de confirmación al click en "Desactivar"', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS.filter(u => u.active && u.id !== 1))
    renderUsersPage()

    await screen.findByText('Juan Empleado')
    const deactivateBtn = screen.getAllByText('Desactivar')[0]
    fireEvent.click(deactivateBtn)

    expect(screen.getByText('¿Desactivar usuario?')).toBeInTheDocument()
    expect(screen.getByText(/historial se mantendrá intacto/i)).toBeInTheDocument()
  })

  it('debería llamar a DELETE /api/users/{id} al confirmar desactivación', async () => {
    axiosMock.onGet('/api/users').reply(200, [
      { id: 2, nombre: 'Juan Empleado', email: 'juan@test.com', rol: 'EMPLEADO', active: true }
    ])
    axiosMock.onDelete('/api/users/2').reply(200, { message: 'Usuario desactivado correctamente' })
    renderUsersPage()

    await screen.findByText('Juan Empleado')
    // Use getAllByText in case modal button is also present
    fireEvent.click(screen.getAllByText('Desactivar')[0])

    // Confirmar en el modal
    const modalTitle = screen.getByText('¿Desactivar usuario?')
    const modalContent = modalTitle.closest('.relative')
    fireEvent.click(within(modalContent).getByText('Desactivar'))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('desactivado'))
    })
  })

  it('el botón "Desactivar" debería estar disabled para el usuario actual', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS.filter(u => u.active))
    renderUsersPage('admin@test.com') // usuario logueado = admin@test.com, id=1

    await screen.findByText('Admin Sistema')

    // Encontrar la fila del admin actual
    const adminRow = screen.getByText('Admin Sistema').closest('tr')
    const deactivateBtn = within(adminRow).getByText('Desactivar')
    expect(deactivateBtn).toBeDisabled()
  })

  // ─── Reactivación ────────────────────────────────────────────────────

  it('debería mostrar botón "Reactivar" para usuarios inactivos', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS)
    renderUsersPage()

    await screen.findByText('Usuario Inactivo')
    expect(screen.getByText('Reactivar')).toBeInTheDocument()
  })

  it('debería llamar PATCH /users/{id}/reactivate al reactivar', async () => {
    axiosMock.onGet('/api/users').reply(200, [
      { id: 3, nombre: 'Pedro García', email: 'i@test.com', rol: 'EMPLEADO', active: false }
    ])
    axiosMock.onPatch('/api/users/3/reactivate').reply(200, { message: 'Usuario reactivado correctamente' })
    renderUsersPage()

    await screen.findByText('Pedro García')
    fireEvent.click(screen.getByText('Reactivar'))

    // Confirmar modal - find confirm button within the modal
    const modalTitle = screen.getByText('¿Reactivar usuario?')
    const modalContent = modalTitle.closest('.relative')
    fireEvent.click(within(modalContent).getByText('Reactivar'))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('reactivado'))
    })
  })

  // ─── Toggle "Mostrar inactivos" ───────────────────────────────────────

  it('debería recargar usuarios con todos los estados al activar "Mostrar inactivos"', async () => {
    axiosMock.onGet('/api/users').reply(200, MOCK_USERS.filter(u => u.active))
    renderUsersPage()
    await screen.findByText('Admin Sistema')

    axiosMock.onGet('/api/users').reply(200, MOCK_USERS) // todos
    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)

    expect(await screen.findByText('Usuario Inactivo')).toBeInTheDocument()
  })
})
