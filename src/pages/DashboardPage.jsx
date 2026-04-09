import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { appointmentService } from '../services/appointmentService'
import { petService } from '../services/petService'
import { ownerService } from '../services/ownerService'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'

function StatCard({ label, value, icon, color }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-3xl font-bold text-gray-900">{value ?? '...'}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState(null)
  const [upcoming, setUpcoming] = useState([])
  const [totals, setTotals] = useState({ pets: null, owners: null })
  const [todaySales, setTodaySales] = useState(null)

  const todayStr = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    appointmentService.getStats().then(setStats).catch(() => {})
    appointmentService.getUpcoming().then(d => setUpcoming(d.slice(0, 5))).catch(() => {})
    petService.getAll().then(d => setTotals(t => ({ ...t, pets: d.length }))).catch(() => {})
    ownerService.getAll().then(d => setTotals(t => ({ ...t, owners: d.length }))).catch(() => {})
    if (isAdmin()) {
      appointmentService.getSales(todayStr, todayStr).then(setTodaySales).catch(() => {})
    }
  }, [])

  const formatTime = (iso) => {
    if (!iso) return '-'
    const d = new Date(iso)
    return format(d, 'dd/MM/yyyy') + ' ' + d.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit', hour12: true })
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          ¡Hola, {user?.nombre}! 👋
        </h1>
        <p className="text-gray-500 mt-1">
          {format(new Date(), "EEEE, d 'de' MMMM yyyy", { locale: es })}
        </p>
      </div>

      {/* Admin — Balance del día */}
      {isAdmin() && (
        <div className="card mb-6 bg-gradient-to-r from-purple-600 to-purple-800 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 text-sm font-medium uppercase tracking-wide">Balance del día</p>
              <p className="text-5xl font-bold mt-1">
                {todaySales ? `$${Number(todaySales.total).toLocaleString('es-CO')}` : '...'}
              </p>
              <p className="text-purple-200 text-sm mt-2">
                {todaySales ? `${todaySales.count} servicio${todaySales.count !== 1 ? 's' : ''} completado${todaySales.count !== 1 ? 's' : ''} hoy` : ''}
              </p>
            </div>
            <div className="text-6xl opacity-30">💰</div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total citas" value={stats?.total} icon="📅" color="bg-purple-100" />
        <StatCard label="Pendientes" value={stats?.pendientes} icon="⏳" color="bg-yellow-100" />
        <StatCard label="Completadas" value={stats?.completadas} icon="✅" color="bg-green-100" />
        <StatCard label="Mascotas" value={totals.pets} icon="🐾" color="bg-blue-100" />
      </div>

      {/* Próximas citas */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Próximas citas</h2>
        {upcoming.length === 0 ? (
          <p className="text-gray-400 text-sm py-4 text-center">No hay citas próximas</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Fecha</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Mascota</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Servicio</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map(apt => (
                  <tr key={apt.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-3 text-gray-700">{formatTime(apt.fechaHora)}</td>
                    <td className="py-3 px-3 font-medium text-gray-900">
                      {apt.petNombre} <span className="text-gray-400">({apt.petRaza})</span>
                    </td>
                    <td className="py-3 px-3 text-gray-700">{apt.servicio}</td>
                    <td className="py-3 px-3"><StatusBadge status={apt.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
