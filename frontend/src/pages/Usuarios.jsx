import { useEffect, useState } from 'react'
import { api } from '../api'
import { ROLES, useStore } from '../store'

export default function Usuarios() {
  const { user, notify } = useStore()
  const [lista, setLista] = useState(null)
  const cargar = () => api.get('/usuarios').then(setLista).catch(e => notify(e.message))
  useEffect(() => { cargar() }, [])

  const accion = async (fn, ok) => { try { await fn(); await cargar(); notify(ok) } catch (e) { notify(e.message) } }
  const bloqueado = u => u.bloqueadoHasta && new Date(u.bloqueadoHasta) > new Date()

  if (!lista) return <p className="empty">Cargando…</p>
  return (
    <>
      <div className="head"><div><h2>Usuarios</h2><p className="sub">Roles y acceso al sistema</p></div></div>
      <div className="card">
        <table>
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
          <tbody>{lista.map(u => (
            <tr key={u.id} className={u.activo ? '' : 'off'}>
              <td>{u.nombre}</td><td>{u.email}</td>
              <td><select value={u.rol} disabled={u.id === user.id} onChange={e => accion(() => api.patch(`/usuarios/${u.id}/rol`, { rol: e.target.value }), 'Rol actualizado')}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></td>
              <td>{!u.activo ? <span className="badge bad">Desactivado</span> : bloqueado(u) ? <span className="badge warn">Bloqueado</span> : <span className="badge">Activo</span>}</td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                {(bloqueado(u) || !u.activo) && <button className="btn sec sm" onClick={() => accion(() => api.patch(`/usuarios/${u.id}/activar`), 'Usuario activado')}>{u.activo ? 'Desbloquear' : 'Activar'}</button>}{' '}
                {u.activo && u.id !== user.id && <button className="btn red sm" onClick={() => accion(() => api.del(`/usuarios/${u.id}`), 'Usuario desactivado')}>Desactivar</button>}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  )
}
