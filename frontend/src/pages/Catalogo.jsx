import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { bs } from '../store'

const FOTO = 'https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&w=1200&q=70'

export default function Catalogo({ publico = false, onLogin }) {
  const [productos, setProductos] = useState([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('todas')
  const [err, setErr] = useState('')
  const [cargando, setCargando] = useState(true)
  const [reserva, setReserva] = useState(null) // producto
  const [form, setForm] = useState({ nombre: '', telefono: '', cantidad: 1 })
  const [enviando, setEnviando] = useState(false)
  const [ok, setOk] = useState('')

  const cargar = () => {
    setCargando(true)
    api.get('/ventas/catalogo').then(setProductos).catch(e => setErr(e.message)).finally(() => setCargando(false))
  }
  useEffect(() => { cargar() }, [])

  const categorias = useMemo(() => ['todas', ...new Set(productos.map(p => p.categoria))], [productos])
  const visibles = productos.filter(p =>
    p.nombre.toLowerCase().includes(q.toLowerCase()) && (cat === 'todas' || p.categoria === cat)
  )

  const abrirReserva = p => { setReserva(p); setOk(''); setErr(''); setForm({ nombre: '', telefono: '', cantidad: 1 }) }

  const reservar = async e => {
    e.preventDefault()
    if (!reserva) return
    if (form.nombre.trim().length < 2) return setErr('Ingresa tu nombre')
    if (form.telefono.trim().length < 6) return setErr('Ingresa un teléfono de contacto')
    setEnviando(true); setErr('')
    try {
      const r = await api.post('/ventas/reservar', { nombre: form.nombre.trim(), telefono: form.telefono.trim(), productoId: reserva.id, cantidad: Number(form.cantidad) })
      setOk(`${r.mensaje} (Reserva #${r.id}, ${r.producto} x${r.cantidad}, vence ${new Date(r.expira).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })})`)
      setReserva(null)
      cargar()
    } catch (e2) { setErr(e2.message) }
    finally { setEnviando(false) }
  }

  return (
    <>
      <div className="card hero">
        <div className="hero-copy">
          <h2>Catálogo de la farmacia</h2>
          <p>Consulta productos disponibles y su precio. {publico ? 'Puedes reservar y recoger en la farmacia (la reserva dura 2 horas).' : 'Vista de consulta del catálogo.'}</p>
          <div className="hero-stats">
            <div className="hero-stat"><span>{productos.length}</span>Productos</div>
            <div className="hero-stat"><span>{productos.filter(p => p.stock > 0).length}</span>En existencia</div>
          </div>
          {publico && onLogin && <div style={{ marginTop: 14 }}><button className="btn sec" onClick={onLogin}>Soy personal / Iniciar sesión</button></div>}
        </div>
        <div className="hero-img" style={{ backgroundImage: `linear-gradient(180deg,rgba(15,92,77,.05),rgba(15,92,77,.25)), url('${FOTO}')` }} aria-hidden="true" />
      </div>

      <div className="card">
        <div className="bar">
          <input placeholder="Buscar medicamento o producto" value={q} onChange={e => setQ(e.target.value)} />
          <select value={cat} onChange={e => setCat(e.target.value)}>
            {categorias.map(c => <option key={c} value={c}>{c === 'todas' ? 'Todas las categorías' : c}</option>)}
          </select>
        </div>
        <p className="sub" style={{ marginTop: 0 }}>{visibles.length} producto(s) encontrado(s)</p>
        {err && <p className="err" role="alert">{err}</p>}
        {ok && <p className="sub" style={{ color: '#15755f', background: '#eaf7f2', padding: '8px 10px', borderRadius: 8 }}>{ok}</p>}
        {cargando ? <p className="empty">Cargando catálogo…</p> : (
          <div className="catalogo-grid">
            {visibles.map(p => {
              const disp = p.stock > 0
              return (
                <div key={p.id} className="card catalogo-item">
                  <div className="catalogo-top">
                    <span className="badge">{p.categoria}</span>
                    <span className={'badge ' + (disp ? '' : 'bad')}>{disp ? 'En existencia' : 'Agotado'}</span>
                  </div>
                  <h3 style={{ marginTop: 10 }}>{p.nombre}</h3>
                  <p className="catalogo-precio">{bs(p.precio)}</p>
                  <p className="sub" style={{ margin: 0 }}>{disp ? `Stock disponible: ${p.stock}` : 'Sin stock por el momento'}</p>
                  {publico && <button className="btn" style={{ marginTop: 12 }} disabled={!disp} onClick={() => abrirReserva(p)}>{disp ? 'Reservar' : 'No disponible'}</button>}
                </div>
              )
            })}
            {!visibles.length && <p className="empty">No se encontraron productos con ese filtro.</p>}
          </div>
        )}
      </div>

      {reserva && (
        <div className="card">
          <div className="head" style={{ marginBottom: 8 }}>
            <div><h3>Reservar: {reserva.nombre}</h3><p className="sub">La reserva dura 2 horas. Pasas a recoger y pagar en la farmacia. (Sujeta a disponibilidad)</p></div>
            <button className="btn sec" type="button" onClick={() => setReserva(null)}>Cerrar</button>
          </div>
          <form className="form" onSubmit={reservar} style={{ maxWidth: 420 }}>
            <label>Tu nombre<input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} required minLength={2} /></label>
            <label>Teléfono de contacto<input value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} required minLength={6} placeholder="Ej. 71234567" /></label>
            <label>Cantidad<input type="number" min="1" max={Math.min(10, reserva.stock)} value={form.cantidad} onChange={e => setForm({ ...form, cantidad: e.target.value })} required /></label>
            <p className="sub">Total estimado: <strong>{bs(Number(form.cantidad || 0) * reserva.precio)}</strong></p>
            <button className="btn" disabled={enviando}>{enviando ? 'Reservando…' : 'Confirmar reserva'}</button>
          </form>
        </div>
      )}
    </>
  )
}
