import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { serviceRecordService } from '../services/serviceRecordService'
import { petService } from '../services/petService'
import { userService } from '../services/userService'
import ConfirmModal from '../components/ConfirmModal'

const SERVICIOS = ['Baño y secado', 'Corte de pelo', 'Baño + corte', 'Corte de uñas', 'Limpieza dental', 'Tratamiento antiparasitario', 'Servicio completo']
const EMPTY = { petId: '', empleadoId: '', servicio: '', descripcion: '', observaciones: '', fotoAntes: null, fotoDespues: null, fechaServicio: '' }

function ImageUpload({ label, value, onChange }) {
  const inputRef = useRef()
  const handleFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onloadend = () => onChange(reader.result)
    reader.readAsDataURL(file)
  }
  return (
    <div>
      <label className="label">{label}</label>
      <div
        className="border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-purple-400 transition-colors bg-gray-50"
        style={{ minHeight: 120 }}
        onClick={() => inputRef.current.click()}
      >
        {value ? (
          <div className="relative group">
            <img src={value} alt={label} className="w-full object-cover" style={{ maxHeight: 200 }} />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <span className="text-white text-sm font-medium">Cambiar foto</span>
              <button
                type="button"
                onClick={e => { e.stopPropagation(); onChange(null); inputRef.current.value = '' }}
                className="bg-red-500 text-white rounded-full px-2 py-0.5 text-xs"
              >Quitar</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <span className="text-3xl mb-2">📷</span>
            <span className="text-sm">Toca para subir imagen</span>
            <span className="text-xs mt-1">JPG, PNG, WEBP</span>
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
    </div>
  )
}

export default function ServiceHistoryPage() {
  const [records, setRecords] = useState([])
  const [pets, setPets] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedPet, setSelectedPet] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [editPhotos, setEditPhotos] = useState(null)
  const [photoForm, setPhotoForm] = useState({ fotoAntes: null, fotoDespues: null })
  const [savingPhotos, setSavingPhotos] = useState(false)
  const [lightboxSrc, setLightboxSrc] = useState(null)

  const fetchAll = async () => {
    try {
      const [recsResult, petsResult, usersResult] = await Promise.allSettled([
        serviceRecordService.getAll(),
        petService.getAll(),
        userService.getAll(true)
      ])
      if (recsResult.status === 'fulfilled') setRecords(recsResult.value)
      else toast.error('Error al cargar historial')
      if (petsResult.status === 'fulfilled') setPets(petsResult.value)
      if (usersResult.status === 'fulfilled') setEmployees(usersResult.value)
    } catch { toast.error('Error al cargar historial') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchAll() }, [])

  const filtered = selectedPet ? records.filter(r => r.petId === Number(selectedPet)) : records

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true)
    const payload = {
      petId: Number(form.petId),
      empleadoId: form.empleadoId ? Number(form.empleadoId) : null,
      servicio: form.servicio,
      descripcion: form.descripcion || null,
      observaciones: form.observaciones || null,
      fotoAntes: form.fotoAntes || null,
      fotoDespues: form.fotoDespues || null,
      fechaServicio: form.fechaServicio || null,
    }
    try {
      await serviceRecordService.create(payload)
      toast.success('Registro guardado')
      setShowModal(false); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al guardar') }
    finally { setSaving(false) }
  }

  const openEditPhotos = (r) => {
    setEditPhotos(r)
    setPhotoForm({ fotoAntes: r.fotoAntes || null, fotoDespues: r.fotoDespues || null })
  }

  const handleSavePhotos = async () => {
    setSavingPhotos(true)
    try {
      await serviceRecordService.updatePhotos(editPhotos.id, photoForm)
      toast.success('Fotos actualizadas')
      setEditPhotos(null); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al guardar fotos') }
    finally { setSavingPhotos(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await serviceRecordService.delete(confirmDelete.id)
      toast.success('Registro eliminado')
      setConfirmDelete(null); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error') }
    finally { setDeleting(false) }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Historial de Servicios</h1>
          <p className="text-sm text-gray-500 mt-1">Registro completo de servicios realizados</p>
        </div>
        <button className="btn-primary" onClick={() => { setForm(EMPTY); setShowModal(true) }}>+ Registrar servicio</button>
      </div>

      <div className="mb-4 flex gap-3 items-center flex-wrap">
        <select className="input-field max-w-xs" value={selectedPet} onChange={e => setSelectedPet(e.target.value)}>
          <option value="">Todas las mascotas</option>
          {pets.map(p => <option key={p.id} value={p.id}>{p.nombre} ({p.ownerNombre})</option>)}
        </select>
        {selectedPet && <button className="btn-secondary text-xs" onClick={() => setSelectedPet('')}>Limpiar filtro</button>}
      </div>

      {loading ? <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div> : (
        <div className="space-y-3">
          {filtered.map(r => (
            <div key={r.id} className="card">
              {/* Cabecera de tarjeta */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-purple-100 flex items-center justify-center text-xl flex-shrink-0">🐾</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-900">{r.petNombre}</h3>
                      <span className="text-xs text-gray-400">{r.petRaza}</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-medium">{r.servicio}</span>
                      {r.appointmentId && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs">✓ Desde cita</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">
                      {r.ownerNombre} · {r.empleadoNombre || 'Sin empleado'}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {r.fechaServicio ? format(new Date(r.fechaServicio), 'dd/MM/yyyy HH:mm') : '-'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap flex-shrink-0">
                  <button className="text-xs px-2.5 py-1 rounded-md bg-gray-50 text-gray-600 hover:bg-gray-100"
                    onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}>
                    {expandedId === r.id ? 'Ocultar' : 'Ver detalle'}
                  </button>
                  <button className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100"
                    onClick={() => openEditPhotos(r)}>📷 Fotos</button>
                  <button className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100"
                    onClick={() => setConfirmDelete(r)}>Eliminar</button>
                </div>
              </div>

              {/* Detalle expandido */}
              {expandedId === r.id && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
                  {r.descripcion && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Descripción</p>
                      <p className="text-sm text-gray-700 mt-1">{r.descripcion}</p>
                    </div>
                  )}
                  {r.observaciones && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Observaciones</p>
                      <p className="text-sm text-gray-700 mt-1">{r.observaciones}</p>
                    </div>
                  )}
                  {(r.fotoAntes || r.fotoDespues) ? (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Fotos del servicio</p>
                      <div className="grid grid-cols-2 gap-3">
                        {r.fotoAntes && (
                          <div>
                            <p className="text-xs text-gray-400 mb-1.5">Antes</p>
                            <img
                              src={r.fotoAntes}
                              alt="Antes"
                              className="w-full aspect-square object-cover rounded-xl cursor-zoom-in hover:opacity-90 transition-opacity shadow-sm"
                              onClick={() => setLightboxSrc(r.fotoAntes)}
                            />
                          </div>
                        )}
                        {r.fotoDespues && (
                          <div>
                            <p className="text-xs text-gray-400 mb-1.5">Después</p>
                            <img
                              src={r.fotoDespues}
                              alt="Después"
                              className="w-full aspect-square object-cover rounded-xl cursor-zoom-in hover:opacity-90 transition-opacity shadow-sm"
                              onClick={() => setLightboxSrc(r.fotoDespues)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 italic">Sin fotos — toca "📷 Fotos" para agregar</p>
                  )}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card text-center py-12">
              <p className="text-4xl mb-3">📋</p>
              <p className="text-gray-400">No hay registros en el historial</p>
            </div>
          )}
        </div>
      )}

      {/* Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <img src={lightboxSrc} alt="Foto" className="max-w-full max-h-full rounded-xl object-contain" />
          <button
            className="absolute top-4 right-4 text-white bg-black/50 rounded-full w-9 h-9 flex items-center justify-center text-lg"
            onClick={() => setLightboxSrc(null)}
          >✕</button>
        </div>
      )}

      {/* Modal crear registro */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-5">Registrar servicio realizado</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Mascota *</label>
                <select className="input-field" value={form.petId} required
                  onChange={e => setForm(f => ({ ...f, petId: e.target.value }))}>
                  <option value="">- Seleccionar mascota -</option>
                  {pets.map(p => <option key={p.id} value={p.id}>{p.nombre} ({p.ownerNombre} {p.ownerApellido})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Servicio *</label>
                  <select className="input-field" value={form.servicio} required
                    onChange={e => setForm(f => ({ ...f, servicio: e.target.value }))}>
                    <option value="">- Seleccionar -</option>
                    {SERVICIOS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Empleado</label>
                  <select className="input-field" value={form.empleadoId}
                    onChange={e => setForm(f => ({ ...f, empleadoId: e.target.value }))}>
                    <option value="">Sin asignar</option>
                    {employees.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Fecha del servicio</label>
                <input type="datetime-local" className="input-field" value={form.fechaServicio}
                  onChange={e => setForm(f => ({ ...f, fechaServicio: e.target.value }))} />
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea className="input-field" rows={2} value={form.descripcion}
                  onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} />
              </div>
              <div>
                <label className="label">Observaciones</label>
                <textarea className="input-field" rows={2} value={form.observaciones}
                  onChange={e => setForm(f => ({ ...f, observaciones: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ImageUpload label="Foto antes" value={form.fotoAntes}
                  onChange={v => setForm(f => ({ ...f, fotoAntes: v }))} />
                <ImageUpload label="Foto después" value={form.fotoDespues}
                  onChange={v => setForm(f => ({ ...f, fotoDespues: v }))} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Registrar servicio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal editar fotos */}
      {editPhotos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setEditPhotos(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-1">Fotos del servicio</h3>
            <p className="text-sm text-gray-500 mb-5">{editPhotos.petNombre} · {editPhotos.servicio}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <ImageUpload label="Foto antes" value={photoForm.fotoAntes}
                onChange={v => setPhotoForm(f => ({ ...f, fotoAntes: v }))} />
              <ImageUpload label="Foto después" value={photoForm.fotoDespues}
                onChange={v => setPhotoForm(f => ({ ...f, fotoDespues: v }))} />
            </div>
            <div className="flex justify-end gap-3">
              <button className="btn-secondary" onClick={() => setEditPhotos(null)}>Cancelar</button>
              <button className="btn-primary" disabled={savingPhotos} onClick={handleSavePhotos}>
                {savingPhotos ? 'Guardando...' : 'Guardar fotos'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal isOpen={!!confirmDelete} title="¿Eliminar registro?"
        message="¿Seguro que deseas eliminar este registro del historial?"
        confirmLabel="Eliminar" onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)} loading={deleting} />
    </div>
  )
}