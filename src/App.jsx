import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import PrivateRoute from './components/PrivateRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import OwnersPage from './pages/OwnersPage'
import PetsPage from './pages/PetsPage'
import AppointmentsPage from './pages/AppointmentsPage'
import ServiceHistoryPage from './pages/ServiceHistoryPage'
import SalesPage from './pages/SalesPage'

export default function App() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/appointments" element={<AppointmentsPage />} />
                <Route path="/pets" element={<PetsPage />} />
                <Route path="/owners" element={<OwnersPage />} />
                <Route path="/service-history" element={<ServiceHistoryPage />} />
                <Route
                  path="/sales"
                  element={
                    <PrivateRoute requireAdmin>
                      <SalesPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <PrivateRoute requireAdmin>
                      <UsersPage />
                    </PrivateRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </PrivateRoute>
        }
      />
    </Routes>
  )
}
