import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { petService } from '../services/petService'
import { ownerService } from '../services/ownerService'
import { petTypeService } from '../services/petTypeService'
import ConfirmModal from '../components/ConfirmModal'

const EMPTY_PET = { nombre: '', raza: '', tipoId: '', edad: '', sexo: '', peso: '', color: '', notasMedicas: '', ownerId: '' }
const EMPTY_TYPE = { nombre: '', emoji: '' }

const EMOJI_SUGGESTIONS = ['🐶','🐱','🐰','🐢','🦜','🐹','🐠','🦎','🐍','🐾','🦊','🐻','🐼','🦁','🐯','🐺','🦝','🦙','🦔','🐇']

export default function PetsPage() {
  const [tab, setTab] = useState('pets')

  // Pets state
  const [pets, setPets] = useState([])
  const [owners, setOwners] = useState([])
  const [petTypes, setPetTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showPetModal, setShowPetModal] = useState(false)
  const [editPet, setEditPet] = useState(null)
  const [petForm, setPetForm] = useState(EMPTY_PET)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [search, setSearch] = useState('')

  // Pet types state
  const [typeForm, setTypeForm] = useState(EMPTY_TYPE)
  const [savingType, setSavingType] = useState(false)
  const [confirmDeleteType, setConfirmDeleteType] = useState(null)
  const [deletingType, setDeletingType] = useState(false)

  const fetchAll = async () => {
    try {
      const [petsData, ownersData, typesData] = await Promise.all([
        petService.getAll(),
        ownerService.getAll(),
        petTypeService.getAll(),
      ])
      setPets(petsData)
      setOwners(ownersData)
      setPetTypes(typesData)
    } catch { toast.error('Error al cargar datos') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchAll() }, [])

  const filtered = pets.filter(p =>
    p.nombre.toLowerCase().includes(search.toLowerCase()) ||
    p.raza.toLowerCase().includes(search.toLowerCase()) ||
    `${p.ownerNombre} ${p.ownerApellido}`.toLowerCase().includes(search.toLowerCase())
  )

  const openCreate = () => { setEditPet(null); setPetForm(EMPTY_PET); setShowPetModal(true) }
  const openEdit = (p) => {
    setEditPet(p)
    setPetForm({
      nombre: p.nombre, raza: p.raza, tipoId: p.tipoId || '',
      edad: p.edad || '', sexo: p.sexo || '', peso: p.peso || '',
      color: p.color || '', notasMedicas: p.notasMedicas || '', ownerId: p.ownerId
    })
    setShowPetModal(true)
  }

  const handlePetSubmit = async (e) => {
    e.preventDefault(); setSaving(true)
    const payload = {
      ...petForm,
      tipoId: petForm.tipoId ? Number(petForm.tipoId) : null,
      edad: petForm.edad ? Number(petForm.edad) : null,
      peso: petForm.peso ? Number(petForm.peso) : null,
      ownerId: Number(petForm.ownerId)
    }
    try {
      if (editPet) { await petService.update(editPet.id, payload); toast.success('Mascota actualizada') }
      else { await petService.create(payload); toast.success('Mascota registrada') }
      setShowPetModal(false); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al guardar') }
    finally { setSaving(false) }
  }

  const handlePetDelete = async () => {
    setDeleting(true)
    try {
      await petService.delete(confirmDelete.id)
      toast.success('Mascota eliminada')
      setConfirmDelete(null); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al eliminar') }
    finally { setDeleting(false) }
  }

  const handleTypeSubmit = async (e) => {
    e.preventDefault(); setSavingType(true)
    try {
      await petTypeService.create(typeForm)
      toast.success('Tipo creado')
      setTypeForm(EMPTY_TYPE); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al crear tipo') }
    finally { setSavingType(false) }
  }

  const handleTypeDelete = async () => {
    setDeletingType(true)
    try {
      await petTypeService.delete(confirmDeleteType.id)
      toast.success('Tipo eliminado')
      setConfirmDeleteType(null); fetchAll()
    } catch (err) { toast.error(err.response?.data?.message || 'Error al eliminar') }
    finally { setDeletingType(false) }
  }

  const getPetTypeDisplay = (p) => {
    if (p.tipoEmoji && p.tipoNombre) return `${p.tipoEmoji} ${p.tipoNombre}`
    return '🐾'
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mascotas</h1>
        {tab === 'pets' && <button className="btn-primary" onClick={openCreate}>+ Nueva mascota</button>}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        <button
          onClick={() => setTab('pets')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === 'pets' ? 'border-purple-600 text-purple-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          🐾 Mascotas
        </button>
        <button
          onClick={() => setTab('types')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === 'types' ? 'border-purple-600 text-purple-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          🏷️ Tipos de mascota
        </button>
      </div>

      {/* ── PETS TAB ── */}
      {tab === 'pets' && (
        <>
          <div className="mb-4">
            <input className="input-field max-w-xs" placeholder="Buscar por nombre, raza o dueño..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="table-container">
            {loading ? <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div> : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Mascota</th>
                    <th className="table-header hidden sm:table-cell">Tipo</th>
                    <th className="table-header hidden sm:table-cell">Raza</th>
                    <th className="table-header hidden md:table-cell">Edad / Sexo</th>
                    <th className="table-header hidden md:table-cell">Peso</th>
                    <th className="table-header">Dueño</th>
                    <th className="table-header">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="table-cell font-medium text-gray-900">{p.nombre}</td>
                      <td className="table-cell hidden sm:table-cell">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-800 text-xs font-medium">
                          {getPetTypeDisplay(p)}
                        </span>
                      </td>
                      <td className="table-cell hidden sm:table-cell">{p.raza}</td>
                      <td className="table-cell text-gray-500 hidden md:table-cell">
                        {p.edad ? `${p.edad} años` : '-'} {p.sexo ? `/ ${p.sexo === 'M' ? '♂' : '♀'}` : ''}
                      </td>
                      <td className="table-cell text-gray-500 hidden md:table-cell">{p.peso ? `${p.peso} kg` : '-'}</td>
                      <td className="table-cell">
                        <span className="text-purple-700 font-medium">{p.ownerNombre} {p.ownerApellido}</span>
                        <br /><span className="text-xs text-gray-400">{p.ownerTelefono}</span>
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-2">
                          <button className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100" onClick={() => openEdit(p)}>Editar</button>
                          <button className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100" onClick={() => setConfirmDelete(p)}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan="7" className="text-center py-10 text-gray-400">No hay mascotas registradas</td></tr>}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* ── TYPES TAB ── */}
      {tab === 'types' && (
        <div className="max-w-2xl">
          {/* Create form */}
          <div className="card mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Crear nuevo tipo de mascota</h3>
            <form onSubmit={handleTypeSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nombre *</label>
                  <input className="input-field" placeholder="Ej: Perro" value={typeForm.nombre} required
                    onChange={e => setTypeForm(f => ({ ...f, nombre: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Emoji *</label>
                  <input className="input-field" placeholder="🐶" value={typeForm.emoji} required
                    onChange={e => setTypeForm(f => ({ ...f, emoji: e.target.value }))} />
                </div>
              </div>
              <div>
                <p className="label mb-2">Sugerencias</p>
                <div className="flex flex-wrap gap-2">
                  {EMOJI_SUGGESTIONS.map(emoji => (
                    <button key={emoji} type="button"
                      onClick={() => setTypeForm(f => ({ ...f, emoji }))}
                      className={`text-xl px-2 py-1 rounded-lg border transition-colors ${typeForm.emoji === emoji ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}>
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="btn-primary" disabled={savingType}>
                  {savingType ? 'Guardando...' : '+ Crear tipo'}
                </button>
              </div>
            </form>
          </div>

          {/* Types list */}
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4">Tipos registrados</h3>
            {loading ? <p className="text-gray-400 text-sm">Cargando...</p> : (
              <div className="divide-y divide-gray-100">
                {petTypes.map(t => (
                  <div key={t.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{t.emoji}</span>
                      <span className="font-medium text-gray-800">{t.nombre}</span>
                    </div>
                    <button
                      className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100"
                      onClick={() => setConfirmDeleteType(t)}>
                      Eliminar
                    </button>
                  </div>
                ))}
                {petTypes.length === 0 && <p className="text-gray-400 text-sm py-4 text-center">No hay tipos registrados</p>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pet Modal */}
      {showPetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowPetModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-5">{editPet ? 'Editar mascota' : 'Registrar mascota'}</h3>
            <form onSubmit={handlePetSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nombre *</label>
                  <input className="input-field" value={petForm.nombre} required
                    onChange={e => setPetForm(f => ({ ...f, nombre: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Raza *</label>
                  <input className="input-field" value={petForm.raza} required
                    onChange={e => setPetForm(f => ({ ...f, raza: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Tipo de mascota</label>
                <select className="input-field" value={petForm.tipoId}
                  onChange={e => setPetForm(f => ({ ...f, tipoId: e.target.value }))}>
                  <option value="">- Sin tipo -</option>
                  {petTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.emoji} {t.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Edad (años)</label>
                  <input type="number" min="0" className="input-field" value={petForm.edad}
                    onChange={e => setPetForm(f => ({ ...f, edad: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Sexo</label>
                  <select className="input-field" value={petForm.sexo}
                    onChange={e => setPetForm(f => ({ ...f, sexo: e.target.value }))}>
                    <option value="">- Seleccionar -</option>
                    <option value="M">Macho</option>
                    <option value="F">Hembra</option>
                  </select>
                </div>
                <div>
                  <label className="label">Peso (kg)</label>
                  <input type="number" step="0.1" min="0" className="input-field" value={petForm.peso}
                    onChange={e => setPetForm(f => ({ ...f, peso: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Color</label>
                  <input className="input-field" value={petForm.color}
                    onChange={e => setPetForm(f => ({ ...f, color: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Dueño *</label>
                <select className="input-field" value={petForm.ownerId} required
                  onChange={e => setPetForm(f => ({ ...f, ownerId: e.target.value }))}>
                  <option value="">- Seleccionar dueño -</option>
                  {owners.map(o => <option key={o.id} value={o.id}>{o.nombre} {o.apellido}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Notas médicas</label>
                <textarea className="input-field" rows={3} value={petForm.notasMedicas}
                  onChange={e => setPetForm(f => ({ ...f, notasMedicas: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowPetModal(false)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : (editPet ? 'Actualizar' : 'Registrar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal isOpen={!!confirmDelete} title="¿Eliminar mascota?"
        message={`¿Seguro que deseas eliminar a "${confirmDelete?.nombre}"?`}
        confirmLabel="Eliminar" onConfirm={handlePetDelete} onCancel={() => setConfirmDelete(null)} loading={deleting} />

      <ConfirmModal isOpen={!!confirmDeleteType} title="¿Eliminar tipo?"
        message={`¿Seguro que deseas eliminar el tipo "${confirmDeleteType?.emoji} ${confirmDeleteType?.nombre}"?`}
        confirmLabel="Eliminar" onConfirm={handleTypeDelete} onCancel={() => setConfirmDeleteType(null)} loading={deletingType} />
    </div>
  )
}
