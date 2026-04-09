// Mock de react-hot-toast para tests
const toast = {
  success: jest.fn(),
  error: jest.fn(),
  loading: jest.fn(),
  dismiss: jest.fn(),
}

export default toast
export const Toaster = () => null
