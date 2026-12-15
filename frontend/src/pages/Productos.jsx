import { useState } from 'react'
import { useStore, bs } from '../store'

export default function Productos() {
  const { s, user, addProducto, updProducto, toggleProducto, addCategoria } = useStore()
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [soloBajo, setSoloBajo] = useState(false), [f, setF] = useState(null), [nc, setNc] = useState('')
  const lista = s.productos.filter(p =>
    p.nombre.toLowerCase().includes(q.toLowerCase())
    && (!cat || String(p.categoriaId) === String(cat))
    && (!soloBajo || p.stock <= p.minimo)
  )
  const activas = s.categorias.filter(c => c.activo)

  const nuevo = () => setF({ nombre: '', categoriaId: activas[0]?.id ?? '', precio: '', minimo: 10 })
  const editar = p => setF({ id: p.id, nombre: p.nombre, categoriaId: p.categoriaId, precio: p.precio, minimo: p.minimo })
  const guardar = async e => {
    e.preventDefault()
    const error = await (f.id ? updProducto(f) : addProducto(f))
    if (!error) setF(null)           // si hubo error el formulario queda abierto
  }
  const set = k => e => setF({ ...f, [k]: e.target.value })
  return (
    <>
      <div className="head"><div><h2>Productos y categorías</h2><p className="sub">{lista.length} productos mostrados · {s.productos.length} en total</p></div>
        <button className="btn" onClick={nuevo} disabled={!activas.length}>Nuevo producto</button></div>
      <div className="split">
        <div className="card">
          <div className="bar">
            <input placeholder="Buscar por nombre" value={q} onChange={e => setQ(e.target.value)} />
            <select value={cat} onChange={e => setCat(e.target.value)}><option value="">Todas las categorías</option>{s.categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 10, color: '#5f726c', fontSize: 13 }}>
            <input type="checkbox" checked={soloBajo} onChange={e => setSoloBajo(e.target.checked)} /> Mostrar solo bajo stock
          </label>
          <table>
            <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {lista.map(p => (
                <tr key={p.id} className={p.activo ? '' : 'off'}>
                  <td>{p.nombre}</td><td>{p.cat}</td><td>{bs(p.precio)}</td>
                  <td><span className={'badge ' + (p.stock <= p.minimo ? 'bad' : '')}>{p.stock}</span></td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button className="btn sec sm" onClick={() => editar(p)}>Editar</button>{' '}
                    {user.rol !== 'Farmacéutico' && <button className="btn red sm" onClick={() => toggleProducto(p)}>{p.activo ? 'Desactivar' : 'Activar'}</button>}
                  </td>
                </tr>
              ))}
              {!lista.length && <tr><td colSpan="5" className="empty">Sin resultados. Pruebe con otro nombre o categoría.</td></tr>}
            </tbody>
          </table>
        </div>
        <div>
          {f && (
            <form className="card form" onSubmit={guardar}>
              <h3>{f.id ? 'Editar producto' : 'Nuevo producto'}</h3>
              <label>Nombre<input required minLength={2} maxLength={100} value={f.nombre} onChange={set('nombre')} /></label>
              <label>Categoría<select value={f.categoriaId} onChange={set('categoriaId')}>{activas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
              <label>Precio (Bs)<input required type="number" step="0.01" min="0.01" value={f.precio} onChange={set('precio')} /></label>
              <label>Stock mínimo<input required type="number" min="0" step="1" value={f.minimo} onChange={set('minimo')} /></label>
              <button className="btn">Guardar</button><button type="button" className="btn sec" onClick={() => setF(null)}>Cancelar</button>
            </form>
          )}
          <div className="card">
            <h3>Categorías</h3>
            <div className="chips">{s.categorias.map(c => <span key={c.id} className="badge">{c.nombre}</span>)}</div>
            <div className="bar" style={{ marginTop: 12, marginBottom: 0 }}>
              <input placeholder="Nueva categoría" value={nc} onChange={e => setNc(e.target.value)} />
              <button className="btn sec" disabled={nc.trim().length < 3} onClick={async () => { if (!(await addCategoria(nc.trim()))) setNc('') }}>Agregar</button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
