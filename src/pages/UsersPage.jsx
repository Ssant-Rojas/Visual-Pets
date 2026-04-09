import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { userService } from '../services/userService'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import ConfirmModal from '../components/ConfirmModal'
import { format } from 'date-fns'

const EMPTY_FORM = { nombre: '', email: '', password: '', rol: 'EMPLEADO' }

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showInactive, setShowInactive] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(null)
  const [confirmReactivate, setConfirmReactivate] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchUsers = async () => {
    try {
      const data = await userService.getAll(!showInactive ? true : undefined)
      setUsers(data)
    } catch {
      toast.error('Error al cargar usuarios')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [showInactive])

  const openCreate = () => {
    setEditUser(null)
    setForm(EMPTY_FORM)
    setShowModal(true)
  }

  const openEdit = (u) => {
    setEditUser(u)
    setForm({ nombre: u.nombre, email: u.email, password: '', rol: u.rol })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editUser) {
        const payload = { ...form }
        if (!payload.password) delete payload.password
        await userService.update(editUser.id, payload)
        toast.success('Usuario actualizado')
      } else {
        await userService.create(form)
        toast.success('Usuario creado correctamente')
      }
      setShowModal(false)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar usuario')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async () => {
    setActionLoading(true)
    try {
      await userService.deactivate(confirmDeactivate.id)
      toast.success(`Usuario "${confirmDeactivate.nombre}" desactivado`)
      setConfirmDeactivate(null)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al desactivar usuario')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReactivate = async () => {
    setActionLoading(true)
    try {
      await userService.reactivate(confirmReactivate.id)
      toast.success(`Usuario "${confirmReactivate.nombre}" reactivado`)
      setConfirmReactivate(null)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al reactivar usuario')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="text-sm text-gray-500 mt-1">Solo administradores pueden gestionar usuarios</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={e => setShowInactive(e.target.checked)}
              className="rounded"
            />
            Mostrar inactivos
          </label>
          <button className="btn-primary" onClick={openCreate}>
            + Nuevo usuario
          </button>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-header">Nombre</th>
                <th className="table-header hidden sm:table-cell">Email</th>
                <th className="table-header">Rol</th>
                <th className="table-header hidden sm:table-cell">Estado</th>
                <th className="table-header hidden md:table-cell">Creado</th>
                <th className="table-header">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u.id} className={`hover:bg-gray-50 ${!u.active ? 'opacity-60' : ''}`}>
                  <td className="table-cell font-medium text-gray-900">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-xs font-bold text-purple-700">
                        {u.nombre.charAt(0)}
                      </div>
                      {u.nombre}
                      {u.id === currentUser?.id && (
                        <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">Tú</span>
                      )}
                    </div>
                  </td>
                  <td className="table-cell text-gray-500 hidden sm:table-cell">{u.email}</td>
                  <td className="table-cell">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      u.rol === 'ADMIN' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700'
                    }`}>{u.rol}</span>
                  </td>
                  <td className="table-cell hidden sm:table-cell"><StatusBadge status={u.active} /></td>
                  <td className="table-cell text-gray-500 hidden md:table-cell">
                    {u.createdAt ? format(new Date(u.createdAt), 'dd/MM/yyyy') : '-'}
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <button
                        className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                        onClick={() => openEdit(u)}
                      >
                        Editar
                      </button>
                      {u.active ? (
                        <button
                          className="text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-40"
                          disabled={u.id === currentUser?.id}
                          title={u.id === currentUser?.id ? 'No puedes desactivarte a ti mismo' : ''}
                          onClick={() => setConfirmDeactivate(u)}
                        >
                          Desactivar
                        </button>
                      ) : (
                        <button
                          className="text-xs px-2.5 py-1 rounded-md bg-green-50 text-green-700 hover:bg-green-100 transition-colors"
                          onClick={() => setConfirmReactivate(u)}
                        >
                          Reactivar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-gray-400">
                    No hay usuarios registrados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-5">
              {editUser ? 'Editar usuario' : 'Crear usuario'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="user-nombre" className="label">Nombre completo</label>
                <input id="user-nombre" className="input-field" value={form.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} required />
              </div>
              <div>
                <label htmlFor="user-email" className="label">Email</label>
                <input id="user-email" type="email" className="input-field" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div>
                <label htmlFor="user-password" className="label">
                  Contraseña {editUser && <span className="text-gray-400 font-normal">(dejar en blanco para no cambiar)</span>}
                </label>
                <input id="user-password" type="password" className="input-field" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required={!editUser} minLength={6} placeholder={editUser ? '••••••' : ''} />
              </div>
              <div>
                <label className="label">Rol</label>
                <select className="input-field" value={form.rol}
                  onChange={e => setForm(f => ({ ...f, rol: e.target.value }))}>
                  <option value="EMPLEADO">Empleado</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : (editUser ? 'Actualizar' : 'Crear usuario')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate confirmation */}
      <ConfirmModal
        isOpen={!!confirmDeactivate}
        title="¿Desactivar usuario?"
        message={`¿Seguro que deseas desactivar a "${confirmDeactivate?.nombre}"? El usuario no podrá iniciar sesión, pero su historial se mantendrá intacto.`}
        confirmLabel="Desactivar"
        confirmClassName="btn-danger"
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(null)}
        loading={actionLoading}
      />

      {/* Reactivate confirmation */}
      <ConfirmModal
        isOpen={!!confirmReactivate}
        title="¿Reactivar usuario?"
        message={`¿Seguro que deseas reactivar la cuenta de "${confirmReactivate?.nombre}"?`}
        confirmLabel="Reactivar"
        confirmClassName="btn-success"
        onConfirm={handleReactivate}
        onCancel={() => setConfirmReactivate(null)}
        loading={actionLoading}
      />
    </div>
  )
}
