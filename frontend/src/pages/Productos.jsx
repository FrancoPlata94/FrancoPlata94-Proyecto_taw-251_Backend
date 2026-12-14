import { useState } from 'react'
import { useStore, stockDe, bs } from '../store'

export default function Productos() {
  const { s, user, addProducto, updProducto, toggleProducto, addCategoria } = useStore()
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [f, setF] = useState(null), [nc, setNc] = useState('')
  const lista = s.productos.filter(p => p.nombre.toLowerCase().includes(q.toLowerCase()) && (!cat || p.cat === cat))
  const nuevo = () => setF({ nombre: '', cat: s.categorias[0], precio: '', minimo: 10 })
  const guardar = e => {
    e.preventDefault()
    const d = { ...f, precio: +f.precio, minimo: +f.minimo }
    f.id ? updProducto(d) : addProducto(d)
    setF(null)
  }
  const set = k => e => setF({ ...f, [k]: e.target.value })
  return (
    <>
      <div className="head"><div><h2>Productos y categorías</h2><p className="sub">{lista.length} productos</p></div><button className="btn" onClick={nuevo}>Nuevo producto</button></div>
      <div className="split">
        <div className="card">
          <div className="bar">
            <input placeholder="Buscar por nombre" value={q} onChange={e => setQ(e.target.value)} />
            <select value={cat} onChange={e => setCat(e.target.value)}><option value="">Todas las categorías</option>{s.categorias.map(c => <option key={c}>{c}</option>)}</select>
          </div>
          <table>
            <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {lista.map(p => {
                const st = stockDe(s, p.id)
                return (
                  <tr key={p.id} className={p.activo ? '' : 'off'}>
                    <td>{p.nombre}</td><td>{p.cat}</td><td>{bs(p.precio)}</td>
                    <td><span className={'badge ' + (st <= p.minimo ? 'bad' : '')}>{st}</span></td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="btn sec sm" onClick={() => setF(p)}>Editar</button>{' '}
                      {user.rol !== 'Farmacéutico' && <button className="btn red sm" onClick={() => toggleProducto(p.id)}>{p.activo ? 'Desactivar' : 'Activar'}</button>}
                    </td>
                  </tr>
                )
              })}
              {!lista.length && <tr><td colSpan="5" className="empty">Sin resultados. Pruebe con otro nombre o categoría.</td></tr>}
            </tbody>
          </table>
        </div>
        <div>
          {f && (
            <form className="card form" onSubmit={guardar}>
              <h3>{f.id ? 'Editar producto' : 'Nuevo producto'}</h3>
              <label>Nombre<input required value={f.nombre} onChange={set('nombre')} /></label>
              <label>Categoría<select value={f.cat} onChange={set('cat')}>{s.categorias.map(c => <option key={c}>{c}</option>)}</select></label>
              <label>Precio (Bs)<input required type="number" step="0.01" min="0" value={f.precio} onChange={set('precio')} /></label>
              <label>Stock mínimo<input required type="number" min="0" value={f.minimo} onChange={set('minimo')} /></label>
              <button className="btn">Guardar</button><button type="button" className="btn sec" onClick={() => setF(null)}>Cancelar</button>
            </form>
          )}
          <div className="card">
            <h3>Categorías</h3>
            <div className="chips">{s.categorias.map(c => <span key={c} className="badge">{c}</span>)}</div>
            <div className="bar" style={{ marginTop: 12, marginBottom: 0 }}>
              <input placeholder="Nueva categoría" value={nc} onChange={e => setNc(e.target.value)} />
              <button className="btn sec" disabled={!nc.trim()} onClick={() => { addCategoria(nc.trim()); setNc('') }}>Agregar</button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
