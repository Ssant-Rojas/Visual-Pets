import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { appointmentService } from '../services/appointmentService'
import { petService } from '../services/petService'
import { userService } from '../services/userService'
import StatusBadge from '../components/StatusBadge'
import ConfirmModal from '../components/ConfirmModal'
import { useAuth } from '../context/AuthContext'

const STATUSES = ['PENDIENTE', 'CONFIRMADA', 'EN_PROGRESO', 'COMPLETADA', 'CANCELADA']
const TERMINAL_STATUSES = ['COMPLETADA', 'CANCELADA']
const NEXT_STATUS = {
  PENDIENTE:   { next: 'CONFIRMADA',  label: 'Confirmar' },
  CONFIRMADA:  { next: 'EN_PROGRESO', label: 'Iniciar' },
  EN_PROGRESO: { next: 'COMPLETADA',  label: 'Completar' },
}
const formatCurrency = (v) => v ? `$${Number(v).toLocaleString('es-CO')}` : '-'
const SERVICIOS = ['Baño y secado', 'Corte de pelo', 'Baño + corte', 'Corte de uñas', 'Limpieza dental', 'Tratamiento antiparasitario', 'Servicio completo']
const HOURS = ['1','2','3','4','5','6','7','8','9','10','11','12']
const MINUTES = ['00','15','30','45']
const EMPTY = { petId: '', empleadoId: '', servicio: '', notas: '', precio: '' }

// Convert date + hour + minute + ampm → "YYYY-MM-DDTHH:MM"
function buildDateTime(date, hour, minute, ampm) {
  if (!date || !hour) return ''
  let h = parseInt(hour)
  if (ampm === 'AM' && h === 12) h = 0
  else if (ampm === 'PM' && h !== 12) h += 12
  return `${date}T${String(h).padStart(2, '0')}:${minute}`
}

// Parse "YYYY-MM-DDTHH:MM" → { date, hour, minute, ampm }
function parseDateTime(value) {
  if (!value) return { date: '', hour: '9', minute: '00', ampm: 'AM' }
  const [date, time] = value.split('T')
  const [hStr, min] = time.split(':')
  const h24 = parseInt(hStr)
  let hour, ampm
  if (h24 === 0) { hour = '12'; ampm = 'AM' }
  else if (h24 < 12) { hour = String(h24); ampm = 'AM' }
  else if (h24 === 12) { hour = '12'; ampm = 'PM' }
  else { hour = String(h24 - 12); ampm = 'PM' }
  return { date, hour, minute: min.slice(0, 2), ampm }
}

function DateTimePicker({ value, onChange, required }) {
  const parsed = parseDateTime(value)
  const [date, setDate] = useState(parsed.date)
  const [hour, setHour] = useState(parsed.hour)
  const [minute, setMinute] = useState(parsed.minute)
  const [ampm, setAmpm] = useState(parsed.ampm)

  const update = (d, h, m, ap) => {
    onChange(buildDateTime(d, h, m, ap))
  }

  return (
    <div className="space-y-2">
      <input
        type="date"
        className="input-field"
        value={date}
        required={required}
        onChange={e => { setDate(e.target.value); update(e.target.value, hour, minute, ampm) }}
      />
      <div className="flex gap-2">
        <div className="flex-1">
          <select
            className="input-field"
            value={hour}
            onChange={e => { setHour(e.target.value); update(date, e.target.value, minute, ampm) }}
          >
            {HOURS.map(h => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
        <div className="flex-1">
          <select
            className="input-field"
            value={minute}
            onChange={e => { setMinute(e.target.value); update(date, hour, e.target.value, ampm) }}
          >
            {MINUTES.map(m => <option key={m} value={m}>:{m}</option>)}
          </select>
        </div>
        <div className="flex-1">
          <select
            className="input-field"
            value={ampm}
            onChange={e => { setAmpm(e.target.value); update(date, hour, minute, e.target.value) }}
          >
            <option>AM</option>
            <option>PM</option>
          </select>
        </div>
      </div>
    </div>
  )
}

export default function AppointmentsPage() {
  const { isAdmin } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [pets, setPets] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editApt, setEditApt] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [fechaHora, setFechaHora] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')
  const [advancingId, setAdvancingId] = useState(null)

  const fetchAll = async () => {
    try {
      const [aptsResult, petsResult, usersResult] = await Promise.allSettled([
        appointmentService.getAll(),
        petService.getAll(),
        userService.getAll(true)
      ])
      if (aptsResult.status === 'fulfilled') setAppointments(aptsResult.value)
      else toast.error('Error al cargar citas')
      if (petsResult.status === 'fulfilled') setPets(petsResult.value)
      if (usersResult.status === 'fulfilled') setEmployees(usersResult.value)
    } catch { toast.error('Error al cargar datos') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchAll() }, [])

  const filtered = filterStatus ? appointments.filter(a => a.estado === filterStatus) : appointments

  const openCreate = () => {
    setEditApt(null)
    setForm(EMPTY)
    setFechaHora('')
    setShowModal(true)
  }

  const openEdit = (a) => {
    setEditApt(a)
    setForm({
      petId: a.petId, empleadoId: a.empleadoId || '',
      servicio: a.servicio, notas: a.notas || '',
      precio: a.precio || '', estado: a.estado
    })
    setFechaHora(a.fechaHora ? a.fechaHora.slice(0, 16) : '')
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!fechaHora) { toast.error('Selecciona una fecha y hora'); return }
    setSaving(true)
    const payload = {
      petId: Number(form.petId),
      empleadoId: form.empleadoId ? Number(form.empleadoId) : null,
      fechaHora,
      servicio: form.servicio,
      notas: form.notas || null,
      precio: form.precio ? Number(form.precio) : null,
      estado: form.estado || undefined
    }
    try {
      if (editApt) { await appointmentService.update(editApt.id, payload); toast.success('Cita actualizada') }
      else { await appointmentService.create(payload); toast.success('Cita creada') }
      setShowModal(false); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al guardar') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await appointmentService.delete(confirmDelete.id)
      toast.success('Cita eliminada')
      setConfirmDelete(null); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error') }
    finally { setDeleting(false) }
  }

  const handleAdvanceStatus = async (apt) => {
    const next = NEXT_STATUS[apt.estado]
    if (!next) return
    setAdvancingId(apt.id)
    try {
      await appointmentService.update(apt.id, { ...apt, petId: apt.petId, estado: next.next })
      toast.success(`Cita marcada como ${next.next.toLowerCase().replace('_', ' ')}`)
      fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al actualizar estado') }
    finally { setAdvancingId(null) }
  }

  const formatTime = (iso) => {
    if (!iso) return '-'
    const d = new Date(iso)
    return format(d, 'dd/MM/yyyy') + ' ' + d.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit', hour12: true })
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Citas</h1>
        <button className="btn-primary" onClick={openCreate}>+ Nueva cita</button>
      </div>

      <div className="mb-4 flex gap-2 flex-wrap">
        <button
          className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${!filterStatus ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300'}`}
          onClick={() => setFilterStatus('')}>Todas</button>
        {STATUSES.map(s => (
          <button key={s}
            className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${filterStatus === s ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300'}`}
            onClick={() => setFilterStatus(s)}>{s}</button>
        ))}
      </div>

      <div className="table-container">
        {loading ? <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div> : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-header hidden sm:table-cell">Fecha y hora</th>
                <th className="table-header">Mascota</th>
                <th className="table-header hidden md:table-cell">Dueño</th>
                <th className="table-header hidden lg:table-cell">Servicio</th>
                <th className="table-header hidden lg:table-cell">Empleado</th>
                <th className="table-header hidden sm:table-cell">Precio</th>
                <th className="table-header">Estado</th>
                <th className="table-header">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="table-cell text-gray-700 font-medium hidden sm:table-cell">{formatTime(a.fechaHora)}</td>
                  <td className="table-cell">
                    <span className="font-medium">{a.petNombre}</span>
                    <br /><span className="text-xs text-gray-400">{a.petRaza}</span>
                    <span className="sm:hidden block text-xs text-gray-400 mt-0.5">{formatTime(a.fechaHora)}</span>
                  </td>
                  <td className="table-cell text-gray-600 hidden md:table-cell">{a.ownerNombre}</td>
                  <td className="table-cell hidden lg:table-cell">{a.servicio}</td>
                  <td className="table-cell text-gray-500 hidden lg:table-cell">{a.empleadoNombre || '-'}</td>
                  <td className="table-cell hidden sm:table-cell">{formatCurrency(a.precio)}</td>
                  <td className="table-cell"><StatusBadge status={a.estado} /></td>
                  <td className="table-cell">
                    <div className="flex flex-wrap gap-1.5">
                      {NEXT_STATUS[a.estado] && (
                        <button
                          className="text-xs px-2.5 py-1 rounded-md bg-green-50 text-green-700 hover:bg-green-100 disabled:opacity-50"
                          onClick={() => handleAdvanceStatus(a)}
                          disabled={advancingId === a.id}
                        >
                          {advancingId === a.id ? '...' : NEXT_STATUS[a.estado].label}
                        </button>
                      )}
                      <button className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100" onClick={() => openEdit(a)}>Editar</button>
                      <button className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100" onClick={() => setConfirmDelete(a)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="8" className="text-center py-10 text-gray-400">No hay citas</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-5">{editApt ? 'Editar cita' : 'Nueva cita'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Mascota *</label>
                <select className="input-field" value={form.petId} required
                  onChange={e => setForm(f => ({ ...f, petId: e.target.value }))}>
                  <option value="">- Seleccionar mascota -</option>
                  {pets.map(p => <option key={p.id} value={p.id}>{p.nombre} ({p.ownerNombre} {p.ownerApellido})</option>)}
                </select>
              </div>
              <div>
                <label className="label">Fecha y hora *</label>
                <DateTimePicker value={fechaHora} onChange={setFechaHora} required />
              </div>
              <div>
                <label className="label">Servicio *</label>
                <select className="input-field" value={form.servicio} required
                  onChange={e => setForm(f => ({ ...f, servicio: e.target.value }))}>
                  <option value="">- Seleccionar servicio -</option>
                  {SERVICIOS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Empleado</label>
                  <select className="input-field" value={form.empleadoId}
                    onChange={e => setForm(f => ({ ...f, empleadoId: e.target.value }))}>
                    <option value="">Sin asignar</option>
                    {employees.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Precio</label>
                  <input type="number" step="0.01" min="0" className="input-field" value={form.precio}
                    onChange={e => setForm(f => ({ ...f, precio: e.target.value }))} placeholder="0.00" />
                </div>
              </div>
              {editApt && (
                <div>
                  <label className="label">Estado</label>
                  {!isAdmin() && TERMINAL_STATUSES.includes(editApt.estado) ? (
                    <div className="flex items-center gap-2 mt-1">
                      <StatusBadge status={form.estado} />
                      <p className="text-xs text-gray-400">Solo un administrador puede modificar este estado</p>
                    </div>
                  ) : (
                    <>
                      <select className="input-field" value={form.estado}
                        onChange={e => setForm(f => ({ ...f, estado: e.target.value }))}>
                        {STATUSES.filter(s => isAdmin() || !TERMINAL_STATUSES.includes(s) || s === form.estado)
                          .map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      {form.estado === 'COMPLETADA' && (
                        <p className="text-xs text-green-600 mt-1">✓ Al guardar se creará automáticamente un registro en el historial</p>
                      )}
                    </>
                  )}
                </div>
              )}
              <div>
                <label className="label">Notas</label>
                <textarea className="input-field" rows={2} value={form.notas}
                  onChange={e => setForm(f => ({ ...f, notas: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : (editApt ? 'Actualizar' : 'Crear cita')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal isOpen={!!confirmDelete} title="¿Eliminar cita?"
        message="¿Seguro que deseas eliminar esta cita?"
        confirmLabel="Eliminar" onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)} loading={deleting} />
    </div>
  )
}
