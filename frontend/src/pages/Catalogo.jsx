import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { bs } from '../store'

const FOTOS = [
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=70',
  'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=600&q=70',
  'https://images.unsplash.com/photo-1550572017-edd951aa8f72?auto=format&fit=crop&w=600&q=70',
  'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?auto=format&fit=crop&w=600&q=70',
]
const fotoDe = p => p.imagen || FOTOS[((p.id || 1) - 1) % FOTOS.length]

function Cantidad({ valor, tope, onChange }) {
  return (
    <div className="qty">
      <button type="button" aria-label="Quitar una unidad" onClick={() => onChange(valor - 1)}>−</button>
      <span>{valor}</span>
      <button type="button" aria-label="Agregar una unidad" disabled={valor >= tope} onClick={() => onChange(valor + 1)}>+</button>
    </div>
  )
}

function Tarjeta({ p, publico, cantidad, agregar, cambiarCantidad }) {
  const disp = p.stock > 0
  const tope = Math.min(10, p.stock)
  return (
    <article className="card catalogo-item">
      <div className="catalogo-img" style={{ backgroundImage: `url('${fotoDe(p)}')` }}>
        <span className="badge">{p.categoria}</span>
        {!disp && <span className="badge bad">Agotado</span>}
      </div>
      <div className="catalogo-body">
        <h3>{p.nombre}</h3>
        <p className="catalogo-precio">{bs(p.precio)}</p>
        <p className="sub">{disp ? `${p.stock} unidad(es) disponibles` : 'Sin stock por el momento'}</p>
        {publico && (
          <div className="catalogo-accion">
            {cantidad > 0 ? <Cantidad valor={cantidad} tope={tope} onChange={n => cambiarCantidad(p.id, n)} /> : (
              <button className="btn" disabled={!disp} onClick={() => agregar(p)}>{disp ? 'Agregar al carrito' : 'No disponible'}</button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Catalogo({
  publico = false, onLogin, carrito = {}, agregar = () => {}, cambiarCantidad = () => {},
  quitar = () => {}, carritoAbierto = false, setCarritoAbierto = () => {}, onReservaExitosa,
}) {
  const [productos, setProductos] = useState([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('todas')
  const [err, setErr] = useState('')
  const [cargando, setCargando] = useState(true)
  const [form, setForm] = useState({ nombre: '', telefono: '' })
  const [enviando, setEnviando] = useState(false)
  const [ok, setOk] = useState('')

  const cargar = () => {
    setCargando(true)
    api.get('/ventas/catalogo').then(setProductos).catch(e => setErr(e.message)).finally(() => setCargando(false))
  }
  useEffect(() => { cargar() }, [])

  const items = useMemo(() => Object.values(carrito), [carrito])
  const unidades = items.reduce((a, i) => a + i.cantidad, 0)
  const total = items.reduce((a, i) => a + i.cantidad * i.producto.precio, 0)
  const categorias = useMemo(() => ['todas', ...new Set(productos.map(p => p.categoria))], [productos])
  const visibles = productos.filter(p =>
    p.nombre.toLowerCase().includes(q.toLowerCase()) && (cat === 'todas' || p.categoria === cat)
  )

  const reservar = async e => {
    e.preventDefault()
    if (!items.length) return setErr('Agrega al menos un producto al carrito')
    if (form.nombre.trim().length < 2) return setErr('Ingresa tu nombre')
    if (form.telefono.trim().length < 6) return setErr('Ingresa un teléfono de contacto')
    setEnviando(true); setErr(''); setOk('')
    try {
      const r = await api.post('/ventas/reservar', {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        items: items.map(i => ({ productoId: i.producto.id, cantidad: i.cantidad })),
      })
      const hora = new Date(r.expira).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
      setOk(`¡Reserva #${r.id} confirmada por ${bs(r.total)}! Vence a las ${hora}. Pasa a recoger y pagar en la farmacia.`)
      setForm({ nombre: '', telefono: '' })
      onReservaExitosa?.()
      cargar()
    } catch (e2) { setErr(e2.message) }
    finally { setEnviando(false) }
  }

  const filtros = (
    <div className="bar catalogo-filtros">
      <label className="buscador">
        <span>🔎</span>
        <input placeholder="Buscar medicamento o producto…" value={q} onChange={e => setQ(e.target.value)} />
      </label>
      <select value={cat} onChange={e => setCat(e.target.value)}>
        {categorias.map(c => <option key={c} value={c}>{c === 'todas' ? 'Todas las categorías' : c}</option>)}
      </select>
      <span className="catalogo-count">{visibles.length} producto(s)</span>
    </div>
  )

  const grid = (
    <div className="catalogo-grid">
      {visibles.map(p => <Tarjeta key={p.id} p={p} publico={publico} cantidad={carrito[p.id]?.cantidad ?? 0} agregar={agregar} cambiarCantidad={cambiarCantidad} />)}
      {!visibles.length && <p className="empty">No se encontraron productos con ese filtro.</p>}
    </div>
  )

  const avisos = (
    <>
      {err && <p className="err" role="alert">{err}</p>}
      {ok && <p className="catalogo-ok" role="status">✓ {ok}</p>}
    </>
  )

  // Vista interna (personal): catálogo de solo lectura dentro del panel.
  if (!publico) return (
    <>
      <div className="card hero">
        <div className="hero-copy">
          <h2>Catálogo de la farmacia</h2>
          <p>Consulta productos activos, precios y disponibilidad. Las reservas y ventas se gestionan en la sección correspondiente.</p>
          <div className="hero-stats">
            <div className="hero-stat"><span>{productos.length}</span>Productos</div>
            <div className="hero-stat"><span>{productos.filter(p => p.stock > 0).length}</span>En existencia</div>
          </div>
        </div>
        <div className="hero-img" style={{ backgroundImage: `url('${FOTOS[0]}')` }} aria-hidden="true" />
      </div>
      <div className="card">
        {filtros}{avisos}
        <p className="sub" style={{ marginTop: 0 }}>{cargando ? 'Cargando catálogo…' : `${visibles.length} producto(s) encontrado(s)`}</p>
        {cargando ? <p className="empty">Cargando catálogo…</p> : grid}
      </div>
    </>
  )

  // Vista pública: catálogo + carrito lateral y reserva en un solo paso.
  return (
    <>
      <div className="catalogo-cabecera">
        <div>
          <span className="eyebrow">CATÁLOGO EN LÍNEA</span>
          <h2>Nuestros productos</h2>
          <p>Elige lo que necesitas y agrégalo a tu carrito. Tu reserva dura 2 horas.</p>
        </div>
        <div className="catalogo-resumen">
          <div><b>{productos.length}</b><small>productos</small></div>
          <div><b>{productos.filter(p => p.stock > 0).length}</b><small>disponibles</small></div>
        </div>
      </div>

      {avisos}
      {filtros}

      <div className="catalogo-layout">
        <div className="catalogo-productos">
          {cargando ? <p className="empty">Cargando catálogo…</p> : grid}
        </div>

        <aside id="carrito" className={`carrito${carritoAbierto ? ' abierto' : ''}`}>
          <div className="carrito-head">
            <div><h3>Tu carrito</h3><small>{unidades} producto(s)</small></div>
            <button className="carrito-close" onClick={() => setCarritoAbierto(false)} aria-label="Cerrar carrito">×</button>
          </div>

          {items.length === 0 ? (
            <div className="carrito-vacio">
              <span>🛒</span>
              <p>Aún no agregas productos.</p>
              <small>Pulsa “Agregar al carrito” en cualquier producto.</small>
            </div>
          ) : (
            <>
              <div className="carrito-list">
                {items.map(({ producto: p, cantidad }) => (
                  <div className="carrito-linea" key={p.id}>
                    <div className="carrito-thumb" style={{ backgroundImage: `url('${fotoDe(p)}')` }} />
                    <div className="carrito-info">
                      <strong>{p.nombre}</strong>
                      <small>{bs(p.precio)} c/u</small>
                      <Cantidad valor={cantidad} tope={Math.min(10, p.stock)} onChange={n => cambiarCantidad(p.id, n)} />
                    </div>
                    <div className="carrito-der">
                      <button className="carrito-x" onClick={() => quitar(p.id)} aria-label="Quitar producto">×</button>
                      <b>{bs(cantidad * p.precio)}</b>
                    </div>
                  </div>
                ))}
              </div>
              <div className="carrito-total"><span>Total estimado</span><strong>{bs(total)}</strong></div>
              <form className="carrito-form" onSubmit={reservar}>
                <h4>Confirmar reserva</h4>
                <label>Tu nombre<input value={form.nombre} onChange={e => { setForm({ ...form, nombre: e.target.value }); setErr('') }} placeholder="Nombre y apellido" minLength={2} /></label>
                <label>Teléfono<input value={form.telefono} onChange={e => { setForm({ ...form, telefono: e.target.value }); setErr('') }} placeholder="Ej. 71234567" minLength={6} /></label>
                <button className="btn" disabled={enviando}>{enviando ? 'Reservando…' : 'Reservar carrito'}</button>
                <small>Pagas al recoger en la farmacia. Sin costo de envío.</small>
              </form>
            </>
          )}
          {onLogin && <button className="carrito-login" onClick={onLogin}>¿Eres personal? Inicia sesión</button>}
        </aside>
      </div>
    </>
  )
}
