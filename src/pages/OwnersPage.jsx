import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ownerService } from '../services/ownerService'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY = { nombre: '', apellido: '', telefono: '', email: '', direccion: '' }

export default function OwnersPage() {
  const [owners, setOwners] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editOwner, setEditOwner] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [search, setSearch] = useState('')

  const fetchOwners = async () => {
    try {
      const data = await ownerService.getAll()
      setOwners(data)
    } catch { toast.error('Error al cargar dueños') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchOwners() }, [])

  const filtered = owners.filter(o =>
    `${o.nombre} ${o.apellido}`.toLowerCase().includes(search.toLowerCase()) ||
    o.telefono?.includes(search) || o.email?.toLowerCase().includes(search.toLowerCase())
  )

  const openCreate = () => { setEditOwner(null); setForm(EMPTY); setShowModal(true) }
  const openEdit = (o) => {
    setEditOwner(o)
    setForm({ nombre: o.nombre, apellido: o.apellido, telefono: o.telefono, email: o.email || '', direccion: o.direccion || '' })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (editOwner) { await ownerService.update(editOwner.id, form); toast.success('Dueño actualizado') }
      else { await ownerService.create(form); toast.success('Dueño registrado') }
      setShowModal(false); fetchOwners()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al guardar') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await ownerService.delete(confirmDelete.id)
      toast.success('Dueño eliminado')
      setConfirmDelete(null); fetchOwners()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al eliminar') }
    finally { setDeleting(false) }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dueños de Mascotas</h1>
        <button className="btn-primary" onClick={openCreate}>+ Nuevo dueño</button>
      </div>

      <div className="mb-4">
        <input className="input-field max-w-xs" placeholder="Buscar por nombre, teléfono o email..."
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="table-container">
        {loading ? <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div> : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-header">Nombre</th>
                <th className="table-header">Teléfono</th>
                <th className="table-header hidden sm:table-cell">Email</th>
                <th className="table-header hidden md:table-cell">Dirección</th>
                <th className="table-header hidden sm:table-cell">Mascotas</th>
                <th className="table-header">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(o => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="table-cell font-medium text-gray-900">{o.nombre} {o.apellido}</td>
                  <td className="table-cell">{o.telefono}</td>
                  <td className="table-cell text-gray-500 hidden sm:table-cell">{o.email || '-'}</td>
                  <td className="table-cell text-gray-500 hidden md:table-cell">{o.direccion || '-'}</td>
                  <td className="table-cell hidden sm:table-cell">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-xs font-medium">
                      🐾 {o.totalMascotas}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="flex gap-2">
                      <button className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100" onClick={() => openEdit(o)}>Editar</button>
                      <button className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100" onClick={() => setConfirmDelete(o)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="6" className="text-center py-10 text-gray-400">No hay dueños registrados</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6">
            <h3 className="text-lg font-semibold mb-5">{editOwner ? 'Editar dueño' : 'Registrar dueño'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nombre *</label>
                  <input className="input-field" value={form.nombre} required
                    onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Apellido *</label>
                  <input className="input-field" value={form.apellido} required
                    onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Teléfono *</label>
                <input className="input-field" value={form.telefono} required
                  onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input-field" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="label">Dirección</label>
                <input className="input-field" value={form.direccion}
                  onChange={e => setForm(f => ({ ...f, direccion: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : (editOwner ? 'Actualizar' : 'Registrar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmDelete}
        title="¿Eliminar dueño?"
        message={`¿Seguro que deseas eliminar a "${confirmDelete?.nombre} ${confirmDelete?.apellido}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
        loading={deleting}
      />
    </div>
  )
}
