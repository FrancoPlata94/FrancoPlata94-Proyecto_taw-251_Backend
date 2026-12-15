import { NavLink, Route, Routes, Navigate } from 'react-router-dom'
import { useStore, ROLES, stockDe, dias } from './store'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Productos from './pages/Productos'
import Inventario from './pages/Inventario'
import Alertas from './pages/Alertas'
import Ventas from './pages/Ventas'
import Personas from './pages/Personas'
import Reportes from './pages/Reportes'
import Usuarios from './pages/Usuarios'
import LogAcceso from './pages/LogAcceso'
import Catalogo from './pages/Catalogo'

const TODOS = ROLES, GESTION = ['Dueño', 'Regente'], SOLO_DUENO = ['Dueño']
const RUTAS = [
  ['/', 'Dashboard', GESTION, <Dashboard />],
  ['/catalogo', 'Catálogo', TODOS, <Catalogo />],
  ['/productos', 'Productos y categorías', TODOS, <Productos />],
  ['/inventario', 'Inventario y lotes', TODOS, <Inventario />],
  ['/alertas', 'Alertas', TODOS, <Alertas />],
  ['/ventas', 'Ventas y reservas', TODOS, <Ventas />],
  ['/clientes', 'Clientes', TODOS, <Personas tipo="clientes" />],
  ['/proveedores', 'Proveedores', GESTION, <Personas tipo="proveedores" />],
  ['/reportes', 'Reportes PDF', GESTION, <Reportes />],
  ['/log-acceso', 'Log de acceso', GESTION, <LogAcceso />],
  ['/usuarios', 'Usuarios', SOLO_DUENO, <Usuarios />],
]

export default function App() {
  const { user, logout, toast, s, listo, error, recargar } = useStore()
  if (!user) return <><Login />{toast && <div className="toast">{toast}</div>}</>

  const permitidas = RUTAS.filter(r => r[2].includes(user.rol))
  const nAlertas = s.productos.filter(p => p.activo && stockDe(s, p.id) <= p.minimo).length +
    s.lotes.filter(l => l.cant > 0 && dias(l.vence) <= 30).length
  return (
    <div className="app">
      <aside>
        <div className="brand">
          <div className="brand-mark">✚</div>
          <div><h1>FarmaGest</h1><small>Gestión farmacéutica</small></div>
        </div>
        <nav>
          {permitidas.map(([to, txt]) => (
            <NavLink key={to} to={to} end>{txt}{to === '/alertas' && nAlertas > 0 && <b className="pill">{nAlertas}</b>}</NavLink>
          ))}
        </nav>
        <div className="user"><span>{user.nombre}<small>{user.rol}</small></span><button onClick={logout}>Salir</button></div>
      </aside>
      <main>
        {error ? (
          <div className="card"><h3>No se pudieron cargar los datos</h3><p className="err">{error}</p>
            <button className="btn" onClick={recargar}>Reintentar</button></div>
        ) : !listo ? <p className="empty">Cargando…</p> : (
          <Routes>
            {permitidas.map(([to, , , el]) => <Route key={to} path={to} element={el} />)}
            <Route path="*" element={<Navigate to={permitidas[0][0]} />} />
          </Routes>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
