import { useState } from 'react'
import { useStore, bs } from '../store'

const CFG = {
  clientes: { titulo: 'Clientes', singular: 'cliente', doc: 'C.I.' },
  proveedores: { titulo: 'Proveedores', singular: 'proveedor', doc: 'Productos que suministra' },
}
const VACIO = { nombre: '', telefono: '', doc: '' }

export default function Personas({ tipo }) {
  const { s, addPersona, togglePersona } = useStore()
  const c = CFG[tipo]
  const [f, setF] = useState(VACIO), [sel, setSel] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const compras = id => s.ventas.filter(v => v.clienteId === id && v.estado === 'Pagada')
  const detalle = sel && s.clientes.find(x => x.id === sel)
  const guardar = async e => { e.preventDefault(); if (!(await addPersona(tipo, f))) setF(VACIO) }
  return (
    <>
      <div className="head"><div><h2>{c.titulo}</h2><p className="sub">{s[tipo].length} registrados</p></div></div>
      <div className="split">
        <div className="card">
          <table>
            <thead><tr><th>Nombre</th><th>Teléfono</th><th>{c.doc}</th>{tipo === 'clientes' && <th>Compras</th>}<th></th></tr></thead>
            <tbody>{s[tipo].map(p => (
              <tr key={p.id} className={p.activo ? '' : 'off'} onClick={() => tipo === 'clientes' && setSel(p.id)} style={{ cursor: tipo === 'clientes' ? 'pointer' : 'default' }}>
                <td>{p.nombre}</td><td>{p.telefono}</td><td>{p.doc}</td>
                {tipo === 'clientes' && <td><span className="badge">{compras(p.id).length}</span></td>}
                <td style={{ textAlign: 'right' }}><button className="btn red sm" onClick={e => { e.stopPropagation(); togglePersona(tipo, p) }}>{p.activo ? 'Desactivar' : 'Activar'}</button></td>
              </tr>
            ))}
            {!s[tipo].length && <tr><td colSpan="5" className="empty">Aún no hay registros.</td></tr>}</tbody>
          </table>
          {detalle && (
            <div style={{ marginTop: 16 }}><h3>Historial de {detalle.nombre}</h3>
              {compras(detalle.id).map(v => <div className="line" key={v.id}><span>{new Date(v.fecha).toLocaleDateString('es-BO')} · {v.items.map(i => `${i.cant}× ${i.nombre}`).join(', ')}</span><strong>{bs(v.total)}</strong></div>)}
              {!compras(detalle.id).length && <p className="empty">Este cliente aún no tiene compras.</p>}</div>
          )}
        </div>
        <form className="card form" onSubmit={guardar}>
          <h3>Nuevo {c.singular}</h3>
          <label>Nombre<input required minLength={3} maxLength={80} value={f.nombre} onChange={set('nombre')} /></label>
          <label>Teléfono<input pattern="[0-9+\- ]{7,15}" title="Solo números, entre 7 y 15 dígitos" value={f.telefono} onChange={set('telefono')} /></label>
          <label>{c.doc}<input maxLength={tipo === 'clientes' ? 20 : 200} value={f.doc} onChange={set('doc')} /></label>
          <button className="btn">Guardar</button>
        </form>
      </div>
    </>
  )
}
