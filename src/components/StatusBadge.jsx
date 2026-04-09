const STATUS_CONFIG = {
  // Appointment statuses
  PENDIENTE:    { label: 'Pendiente',    cls: 'bg-yellow-100 text-yellow-800' },
  CONFIRMADA:   { label: 'Confirmada',   cls: 'bg-blue-100 text-blue-800' },
  EN_PROGRESO:  { label: 'En progreso',  cls: 'bg-indigo-100 text-indigo-800' },
  COMPLETADA:   { label: 'Completada',   cls: 'bg-green-100 text-green-800' },
  CANCELADA:    { label: 'Cancelada',    cls: 'bg-red-100 text-red-800' },
  // User statuses
  true:  { label: 'Activo',    cls: 'bg-green-100 text-green-800' },
  false: { label: 'Inactivo',  cls: 'bg-gray-100 text-gray-600' },
}

export default function StatusBadge({ status }) {
  const key = status === true ? 'true' : status === false ? 'false' : status
  const config = STATUS_CONFIG[key] || { label: status, cls: 'bg-gray-100 text-gray-700' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.cls}`}>
      {config.label}
    </span>
  )
}
