import { useState } from 'react'
import { useStore, stockDe, bs } from '../store'

export default function Ventas() {
  const { s, vender, entregar, anular } = useStore()
  const [tab, setTab] = useState('nueva')
  const [q, setQ] = useState(''), [cart, setCart] = useState([]), [cli, setCli] = useState('')
  const total = cart.reduce((a, i) => a + i.cant * i.precio, 0)
  const nombreCli = v => v.clienteNombre || s.clientes.find(c => c.id === v.clienteId)?.nombre || 'Sin cliente'

  const agregar = p => setCart(c => c.find(i => i.pid === p.id)
    ? c.map(i => i.pid === p.id ? { ...i, cant: Math.min(i.cant + 1, stockDe(s, p.id)) } : i)
    : [...c, { pid: p.id, nombre: p.nombre, precio: p.precio, cant: 1 }])
  const cambiar = (pid, d) => setCart(c => c.map(i => i.pid === pid ? { ...i, cant: i.cant + d } : i).filter(i => i.cant > 0))
  const cerrar = async reserva => { if (!(await vender(cart, cli, reserva))) setCart([]) }

  const fmtHora = f => f ? new Date(f).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) : ''
  const vencida = v => v.estado === 'Reservada' && v.reservaExpira && new Date(v.reservaExpira) < new Date()

  return (
    <>
      <div className="head"><h2>Ventas y reservas</h2></div>
      <div className="tabs">{[['nueva', 'Nueva venta'], ['hist', 'Historial']].map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab === 'nueva' ? (
        <div className="split">
          <div className="card">
            <div className="bar"><input placeholder="Buscar producto" value={q} onChange={e => setQ(e.target.value)} /></div>
            <div className="catalog">
              {s.productos.filter(p => p.activo && p.nombre.toLowerCase().includes(q.toLowerCase())).map(p => (
                <button key={p.id} className="item" disabled={!p.stock} onClick={() => agregar(p)}><strong>{p.nombre}</strong><small>{bs(p.precio)} · {p.stock ? `${p.stock} disp.` : 'Agotado'}</small></button>
              ))}
            </div>
          </div>
          <div className="card">
            <h3>Detalle de la venta</h3>
            <label className="form"><select value={cli} onChange={e => setCli(e.target.value)}><option value="">Sin cliente</option>{s.clientes.filter(c => c.activo).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
            {cart.map(i => <div className="line" key={i.pid}><span>{i.nombre}</span><span><button className="btn sec sm" onClick={() => cambiar(i.pid, -1)}>-</button> {i.cant} <button className="btn sec sm" onClick={() => agregar({ id: i.pid })}>+</button></span></div>)}
            {!cart.length && <p className="empty">Toque un producto para agregarlo.</p>}
            <div className="total"><span>Total</span><span>{bs(total)}</span></div>
            <div className="form"><button className="btn" disabled={!cart.length} onClick={() => cerrar(false)}>Cobrar venta</button><button className="btn sec" disabled={!cart.length} onClick={() => cerrar(true)}>Guardar como reserva</button></div>
          </div>
        </div>
      ) : (
        <div className="card">
          <table>
            <thead><tr><th>N.º</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Total</th><th>Estado</th></tr></thead>
            <tbody>
              {s.ventas.map(v => (
                <tr key={v.id}><td>{v.id}</td><td>{new Date(v.fecha).toLocaleDateString('es-BO')}</td>
                  <td>{nombreCli(v)}{v.clienteTelefono && <small className="sub" style={{display:'block'}}>{v.clienteTelefono}</small>}</td>
                  <td>{v.items.map(i => `${i.cant}× ${i.nombre}`).join(', ')}</td><td>{bs(v.total)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{v.estado === 'Reservada'
                    ? <><span className={'badge ' + (vencida(v) ? 'bad' : 'warn')}>{vencida(v) ? 'Vencida' : `Reservada${v.reservaExpira ? ' (hasta ' + fmtHora(v.reservaExpira) + ')' : ''}`}</span>{' '}
                      <button className="btn sm" onClick={() => entregar(v.id)} disabled={vencida(v)}>Entregar</button> <button className="btn red sm" onClick={() => anular(v.id)}>Anular</button></>
                    : <span className={'badge ' + (v.estado === 'Anulada' ? 'bad' : '')}>{v.estado}</span>}</td></tr>
              ))}
              {!s.ventas.length && <tr><td colSpan="6" className="empty">Todavía no hay ventas.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
