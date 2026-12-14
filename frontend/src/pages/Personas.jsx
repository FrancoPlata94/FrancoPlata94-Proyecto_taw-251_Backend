import { useState } from 'react'
import { useStore, bs } from '../store'

const CFG = {
  clientes: { titulo: 'Clientes', singular: 'cliente', doc: 'C.I.' },
  proveedores: { titulo: 'Proveedores', singular: 'proveedor', doc: 'Productos que suministra' },
}
export default function Personas({ tipo }) {
  const { s, addPersona } = useStore()
  const c = CFG[tipo]
  const [f, setF] = useState({ nombre: '', telefono: '', doc: '' }), [sel, setSel] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const compras = id => s.ventas.filter(v => v.clienteId === id && v.estado === 'Pagada')
  const detalle = sel && s.clientes.find(x => x.id === sel)
  return (
    <>
      <div className="head"><div><h2>{c.titulo}</h2><p className="sub">{s[tipo].length} registrados</p></div></div>
      <div className="split">
        <div className="card">
          <table>
            <thead><tr><th>Nombre</th><th>Teléfono</th><th>{c.doc}</th>{tipo === 'clientes' && <th>Compras</th>}</tr></thead>
            <tbody>{s[tipo].map(p => (
              <tr key={p.id} onClick={() => tipo === 'clientes' && setSel(p.id)} style={{ cursor: tipo === 'clientes' ? 'pointer' : 'default' }}>
                <td>{p.nombre}</td><td>{p.telefono}</td><td>{p.doc}</td>
                {tipo === 'clientes' && <td><span className="badge">{compras(p.id).length}</span></td>}
              </tr>
            ))}</tbody>
          </table>
          {detalle && (
            <div style={{ marginTop: 16 }}><h3>Historial de {detalle.nombre}</h3>
              {compras(detalle.id).map(v => <div className="line" key={v.id}><span>{v.fecha} · {v.items.map(i => `${i.cant}× ${i.nombre}`).join(', ')}</span><strong>{bs(v.total)}</strong></div>)}
              {!compras(detalle.id).length && <p className="empty">Este cliente aún no tiene compras.</p>}</div>
          )}
        </div>
        <form className="card form" onSubmit={e => { e.preventDefault(); addPersona(tipo, f); setF({ nombre: '', telefono: '', doc: '' }) }}>
          <h3>Nuevo {c.singular}</h3>
          <label>Nombre<input required value={f.nombre} onChange={set('nombre')} /></label>
          <label>Teléfono<input value={f.telefono} onChange={set('telefono')} /></label>
          <label>{c.doc}<input value={f.doc} onChange={set('doc')} /></label>
          <button className="btn">Guardar</button>
        </form>
      </div>
    </>
  )
}
