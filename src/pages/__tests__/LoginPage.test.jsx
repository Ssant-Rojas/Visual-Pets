import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MockAdapter from 'axios-mock-adapter'
import api from '../../services/api'
import LoginPage from '../LoginPage'
import { AuthProvider } from '../../context/AuthContext'
import toast from 'react-hot-toast'

// Mock de react-hot-toast
jest.mock('react-hot-toast')

// Mock de react-router-dom navigate
const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}))

const axiosMock = new MockAdapter(api)

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('LoginPage', () => {

  beforeEach(() => {
    axiosMock.reset()
    mockNavigate.mockClear()
    jest.clearAllMocks()
    localStorage.clear()
  })

  // ─── Renderizado ─────────────────────────────────────────────────────

  it('debería renderizar el formulario de login correctamente', () => {
    renderLogin()
    expect(screen.getByPlaceholderText('admin@peluqueria.com')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ingresar/i })).toBeInTheDocument()
    expect(screen.getByText('Pets Barber')).toBeInTheDocument()
  })

  it('debería mostrar las credenciales demo en la UI', () => {
    renderLogin()
    expect(screen.getByText(/admin@peluqueria.com/)).toBeInTheDocument()
    expect(screen.getByText(/Admin123!/)).toBeInTheDocument()
  })

  // ─── Inputs ──────────────────────────────────────────────────────────

  it('debería actualizar el input de email al escribir', async () => {
    renderLogin()
    const emailInput = screen.getByPlaceholderText('admin@peluqueria.com')
    await userEvent.type(emailInput, 'test@test.com')
    expect(emailInput).toHaveValue('test@test.com')
  })

  it('debería actualizar el input de contraseña al escribir', async () => {
    renderLogin()
    const passInput = screen.getByPlaceholderText('••••••••')
    await userEvent.type(passInput, 'secret123')
    expect(passInput).toHaveValue('secret123')
  })

  // ─── Submit exitoso ──────────────────────────────────────────────────

  it('debería llamar al API y navegar a / cuando el login es exitoso', async () => {
    const mockResponse = {
      token: 'jwt.tok.en', tipo: 'Bearer',
      id: 1, nombre: 'Admin', email: 'admin@p.com', rol: 'ADMIN'
    }
    axiosMock.onPost('/api/auth/login').reply(200, mockResponse)

    renderLogin()

    await userEvent.type(screen.getByPlaceholderText('admin@peluqueria.com'), 'admin@p.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'Admin123!')
    fireEvent.submit(screen.getByRole('button', { name: /ingresar/i }))

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/')
      expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('Admin'))
    })
  })

  it('debería guardar el token en localStorage después del login exitoso', async () => {
    axiosMock.onPost('/api/auth/login').reply(200, {
      token: 'test.token', id: 1, nombre: 'N', email: 'a@a.com', rol: 'ADMIN'
    })

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText('admin@peluqueria.com'), 'a@a.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'pass')
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }))

    await waitFor(() => {
      expect(localStorage.getItem('token')).toBe('test.token')
    })
  })

  // ─── Submit con error ────────────────────────────────────────────────

  it('debería mostrar toast.error cuando las credenciales son inválidas', async () => {
    axiosMock.onPost('/api/auth/login').reply(401, { message: 'Credenciales inválidas' })

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText('admin@peluqueria.com'), 'bad@bad.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'wrong')
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled()
      expect(mockNavigate).not.toHaveBeenCalled()
    })
  })

  it('debería mostrar mensaje de cuenta desactivada cuando usuario está inactivo', async () => {
    axiosMock.onPost('/api/auth/login').reply(400, { message: 'Cuenta desactivada. Contacte al administrador.' })

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText('admin@peluqueria.com'), 'inactivo@test.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'pass')
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining('Cuenta desactivada')
      )
    })
  })

  // ─── Estado de loading ───────────────────────────────────────────────

  it('debería mostrar "Ingresando..." mientras procesa el login', async () => {
    // Mock con delay
    axiosMock.onPost('/api/auth/login').reply(() =>
      new Promise(resolve => setTimeout(() => resolve([200, { token: 't', id: 1, nombre: 'N', email: 'a@a.com', rol: 'ADMIN' }]), 100))
    )

    renderLogin()
    await userEvent.type(screen.getByPlaceholderText('admin@peluqueria.com'), 'a@a.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'pass')
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }))

    expect(screen.getByText(/ingresando/i)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText(/ingresando/i)).not.toBeInTheDocument())
  })
})
