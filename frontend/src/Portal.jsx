import { useMemo, useState } from 'react'
import Login from './pages/Login'
import Catalogo from './pages/Catalogo'
import { bs } from './store'

const HERO = 'https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=1600&q=80'

export default function Portal() {
  const [ver, setVer] = useState('catalogo') // catalogo | login
  const [carrito, setCarrito] = useState({}) // { [productoId]: { producto, cantidad } }
  const [carritoAbierto, setCarritoAbierto] = useState(false)

  const items = useMemo(() => Object.values(carrito), [carrito])
  const unidades = items.reduce((a, i) => a + i.cantidad, 0)
  const total = items.reduce((a, i) => a + i.cantidad * i.producto.precio, 0)

  const agregar = p => {
    setCarrito(c => {
      const actual = c[p.id]?.cantidad ?? 0
      if (actual >= Math.min(10, p.stock)) return c
      return { ...c, [p.id]: { producto: p, cantidad: actual + 1 } }
    })
    setCarritoAbierto(true)
  }

  const cambiarCantidad = (id, n) => {
    setCarrito(c => {
      if (n <= 0) { const copia = { ...c }; delete copia[id]; return copia }
      const entry = c[id]
      if (!entry) return c
      const tope = Math.min(10, entry.producto.stock)
      return { ...c, [id]: { ...entry, cantidad: Math.min(n, tope) } }
    })
  }

  const quitar = id => setCarrito(c => { const copia = { ...c }; delete copia[id]; return copia })

  const irCatalogo = () => {
    setVer('catalogo')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const irLogin = () => { setVer('login'); window.scrollTo({ top: 0 }) }
  const irA = id => {
    setVer('catalogo')
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  }
  const alternarCarrito = () => {
    setCarritoAbierto(v => !v)
    if (window.innerWidth > 980) document.getElementById('carrito')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  if (ver === 'login') return <Login onVolver={irCatalogo} />

  return (
    <div className="tienda">
      <header className="tienda-head">
        <div className="tienda-head-inner">
          <button className="tienda-brand" onClick={irCatalogo}>
            <span className="tienda-logo">✚</span>
            <span><strong>FarmaGest</strong><small>Catálogo y reservas</small></span>
          </button>
          <nav className="tienda-nav">
            <button onClick={irCatalogo}>Inicio</button>
            <button onClick={() => irA('catalogo')}>Catálogo</button>
            <button onClick={() => irA('como-funciona')}>Cómo funciona</button>
          </nav>
          <div className="tienda-acciones">
            <button className="cart-btn" onClick={alternarCarrito} aria-label="Ver carrito">
              <span className="cart-ico">🛒</span><span className="cart-txt">Carrito</span>
              {unidades > 0 && <b>{unidades}</b>}
            </button>
            <button className="btn" onClick={irLogin}>Iniciar sesión</button>
          </div>
        </div>
      </header>

      <section className="tienda-hero" style={{ backgroundImage: `linear-gradient(100deg,rgba(9,58,47,.92) 0%,rgba(15,92,77,.76) 48%,rgba(15,92,77,.18) 100%), url('${HERO}')` }}>
        <div className="tienda-hero-inner">
          <span className="eyebrow">FARMACIA · RESERVAS EN LÍNEA</span>
          <h1>Tu farmacia, <em>a un clic.</em></h1>
          <p>Explora nuestro catálogo, elige lo que necesitas y resérvalo. Pasas a recogerlo y pagas en la farmacia, sin filas ni llamadas.</p>
          <div className="tienda-hero-cta">
            <button className="btn" onClick={() => irA('catalogo')}>Ver catálogo <span>→</span></button>
            <button className="btn sec" onClick={() => irA('como-funciona')}>Cómo funciona</button>
          </div>
          <div className="tienda-hero-feats">
            <span>⏱️ Reserva por 2 horas</span><span>💊 Productos verificados</span><span>🏥 Recogida en tienda</span>
          </div>
        </div>
      </section>

      <section className="tienda-contenido" id="catalogo">
        <Catalogo
          publico
          onLogin={irLogin}
          carrito={carrito}
          agregar={agregar}
          cambiarCantidad={cambiarCantidad}
          quitar={quitar}
          carritoAbierto={carritoAbierto}
          setCarritoAbierto={setCarritoAbierto}
          onReservaExitosa={() => { setCarrito({}); setCarritoAbierto(false) }}
        />
      </section>

      <section className="tienda-pasos" id="como-funciona">
        <span className="eyebrow">ASÍ DE FÁCIL</span>
        <h2>Reserva en 3 pasos</h2>
        <div className="pasos-grid">
          <div className="paso"><b>01</b><h3>Elige tus productos</h3><p>Busca en el catálogo y agrégalos a tu carrito.</p></div>
          <div className="paso"><b>02</b><h3>Deja tus datos</h3><p>Solo tu nombre y teléfono para confirmar la reserva.</p></div>
          <div className="paso"><b>03</b><h3>Pasa a recoger</h3><p>Recoge y paga en farmacia antes de que venzan las 2 horas.</p></div>
        </div>
      </section>

      <footer className="tienda-foot">
        <div><strong>FarmaGest</strong><small>Gestión farmacéutica · Catálogo y reservas en línea</small></div>
        <span>Los precios y la disponibilidad son confirmados al entregar la reserva.</span>
        <button onClick={irLogin}>Acceso para personal</button>
      </footer>

      {carritoAbierto && <button className="cart-backdrop" onClick={() => setCarritoAbierto(false)} aria-label="Cerrar carrito" />}
      {unidades > 0 && !carritoAbierto && (
        <button className="cart-flotante" onClick={alternarCarrito}>🛒 {unidades} · {bs(total)}</button>
      )}
    </div>
  )
}
