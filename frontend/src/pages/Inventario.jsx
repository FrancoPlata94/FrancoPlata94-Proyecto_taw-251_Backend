import { useEffect, useState } from 'react'
import { useStore, stockDe, dias } from '../store'

export const estadoLote = f => { const d = dias(f); return d < 0 ? ['Vencido', 'bad'] : d <= 30 ? [`Vence en ${d} d`, 'warn'] : ['Vigente', ''] }

export default function Inventario() {
  const { s, addLote } = useStore()
  const activos = s.productos.filter(p => p.activo)
  const [pid, setPid] = useState(activos[0]?.id ?? '')
  const [f, setF] = useState({ codigo: '', cant: '', vence: '', proveedorId: '' })
  const set = k => e => setF({ ...f, [k]: e.target.value })

  // Mantener seleccionado un producto válido cuando se cargan/actualizan los productos
  useEffect(() => {
    if (!activos.length) { if (pid !== '') setPid(''); return }
    if (!activos.some(p => String(p.id) === String(pid))) setPid(activos[0].id)
  }, [activos, pid])

  const p = activos.find(x => String(x.id) === String(pid))
  if (!activos.length) return <p className="empty">Primero registre un producto en Productos y categorías.</p>

  const lotes = s.lotes.filter(l => String(l.pid) === String(pid)).sort((a, b) => a.vence.localeCompare(b.vence))
  const guardar = async e => {
    e.preventDefault()
    if (!p) return
    const error = await addLote(p.id, f)
    if (!error) setF({ ...f, codigo: '', cant: '', vence: '' })
  }
  return (
    <>
      <div className="head"><div><h2>Inventario y lotes</h2><p className="sub">Las ventas descuentan primero el lote que vence antes</p></div>
        <select value={pid} onChange={e => setPid(e.target.value)}>{activos.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></div>
      <div className="split">
        <div className="card">
          <h3>{p?.nombre} · {stockDe(s, p?.id)} unidades disponibles</h3>
          <table>
            <thead><tr><th>Lote</th><th>Cantidad</th><th>Vencimiento</th><th>Estado</th></tr></thead>
            <tbody>
              {lotes.map(l => { const [t, c] = estadoLote(l.vence); return <tr key={l.id}><td>{l.codigo}</td><td>{l.cant}</td><td>{l.vence}</td><td><span className={'badge ' + c}>{t}</span></td></tr> })}
              {!lotes.length && <tr><td colSpan="4" className="empty">Este producto aún no tiene lotes. Registre una entrada.</td></tr>}
            </tbody>
          </table>
        </div>
        <form className="card form" onSubmit={guardar}>
          <h3>Registrar entrada</h3>
          <label>Código de lote<input required value={f.codigo} onChange={set('codigo')} /></label>
          <label>Cantidad<input required type="number" min="1" step="1" value={f.cant} onChange={set('cant')} /></label>
          <label>Fecha de vencimiento<input required type="date" min={new Date().toISOString().slice(0, 10)} value={f.vence} onChange={set('vence')} /></label>
          <label>Proveedor (opcional)<select value={f.proveedorId} onChange={set('proveedorId')}><option value="">Sin proveedor</option>{s.proveedores.map(v => <option key={v.id} value={v.id}>{v.nombre}</option>)}</select></label>
          <button className="btn" disabled={!p}>Guardar entrada</button>
        </form>
      </div>
      <div className="card">
        <h3>Últimos movimientos</h3>
        <table>
          <thead><tr><th>Fecha</th><th>Tipo</th><th>Producto</th><th>Cantidad</th><th>Referencia</th></tr></thead>
          <tbody>
            {s.movimientos.slice(0, 8).map((m, i) => <tr key={i}><td>{m.fecha}</td><td><span className={'badge ' + (m.tipo === 'Salida' ? 'warn' : '')}>{m.tipo}</span></td><td>{s.productos.find(x => String(x.id) === String(m.pid))?.nombre}</td><td>{m.cant}</td><td>{m.ref}</td></tr>)}
            {!s.movimientos.length && <tr><td colSpan="5" className="empty">Aún no hay movimientos. Se registran al vender o ingresar lotes.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
