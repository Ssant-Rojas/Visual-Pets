import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MockAdapter from 'axios-mock-adapter'
import api from '../../services/api'
import DashboardPage from '../DashboardPage'
import { AuthProvider } from '../../context/AuthContext'

const axiosMock = new MockAdapter(api)

const MOCK_STATS    = { total: 15, pendientes: 5, completadas: 8 }
const MOCK_UPCOMING = [
  { id: 1, petNombre: 'Rocky', petRaza: 'Bulldog', ownerNombre: 'Ana López',
    empleadoNombre: 'Carlos', servicio: 'Baño y secado', estado: 'PENDIENTE',
    fechaHora: new Date(Date.now() + 86400000).toISOString() },
  { id: 2, petNombre: 'Luna', petRaza: 'Poodle', ownerNombre: 'María García',
    empleadoNombre: null, servicio: 'Corte de pelo', estado: 'CONFIRMADA',
    fechaHora: new Date(Date.now() + 172800000).toISOString() },
]
const MOCK_PETS     = [{ id: 1 }, { id: 2 }, { id: 3 }]
const MOCK_OWNERS   = [{ id: 1 }, { id: 2 }]

function renderDashboard(rol = 'ADMIN') {
  localStorage.setItem('token', 'tok')
  localStorage.setItem('user', JSON.stringify({ id: 1, nombre: 'Test User', email: 't@t.com', rol }))

  return render(
    <MemoryRouter>
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('DashboardPage', () => {

  beforeEach(() => {
    axiosMock.reset()
    localStorage.clear()
    axiosMock.onGet('/api/appointments/stats').reply(200, MOCK_STATS)
    axiosMock.onGet('/api/appointments/upcoming').reply(200, MOCK_UPCOMING)
    axiosMock.onGet('/api/pets').reply(200, MOCK_PETS)
    axiosMock.onGet('/api/owners').reply(200, MOCK_OWNERS)
  })

  it('debería mostrar el saludo con el nombre del usuario', async () => {
    renderDashboard()
    expect(await screen.findByText(/¡Hola, Test User!/i)).toBeInTheDocument()
  })

  it('debería mostrar las estadísticas de citas', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(screen.getByText('15')).toBeInTheDocument() // total
      expect(screen.getByText('5')).toBeInTheDocument()  // pendientes
      expect(screen.getByText('8')).toBeInTheDocument()  // completadas
    })
  })

  it('debería mostrar el conteo de mascotas', async () => {
    renderDashboard()
    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument()
    })
  })

  it('debería renderizar las próximas citas en la tabla', async () => {
    renderDashboard()
    expect(await screen.findByText('Rocky')).toBeInTheDocument()
    expect(screen.getByText('Luna')).toBeInTheDocument()
    expect(screen.getByText('Baño y secado')).toBeInTheDocument()
    expect(screen.getByText('Corte de pelo')).toBeInTheDocument()
  })

  it('debería mostrar los badges de estado correctamente', async () => {
    renderDashboard()
    expect(await screen.findByText('Pendiente')).toBeInTheDocument()
    expect(screen.getByText('Confirmada')).toBeInTheDocument()
  })

  it('debería mostrar mensaje "No hay citas próximas" cuando la lista está vacía', async () => {
    axiosMock.onGet('/api/appointments/upcoming').reply(200, [])
    renderDashboard()
    expect(await screen.findByText('No hay citas próximas')).toBeInTheDocument()
  })

  it('debería funcionar correctamente para EMPLEADO', async () => {
    renderDashboard('EMPLEADO')
    expect(await screen.findByText(/¡Hola, Test User!/i)).toBeInTheDocument()
  })
})
