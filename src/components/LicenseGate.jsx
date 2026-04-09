import { useEffect, useState } from 'react'
import { fetchLicenseStatus } from '../license'
import LicenseExpiredScreen from './LicenseExpiredScreen'

export default function LicenseGate({ children }) {
  const [status, setStatus] = useState(null) // null = cargando

  useEffect(() => {
    fetchLicenseStatus()
      .then(setStatus)
      .catch(() => setStatus({ valid: true })) // si el backend no responde, no bloquear
  }, [])

  if (status === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-950 to-gray-900">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-400" />
      </div>
    )
  }

  if (!status.valid) {
    return <LicenseExpiredScreen license={status} />
  }

  return children
}
