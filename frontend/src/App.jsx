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

const TODOS = ROLES, GESTION = ['Dueño', 'Regente']
const RUTAS = [
  ['/', 'Dashboard', GESTION, <Dashboard />],
  ['/productos', 'Productos y categorías', TODOS, <Productos />],
  ['/inventario', 'Inventario y lotes', TODOS, <Inventario />],
  ['/alertas', 'Alertas', TODOS, <Alertas />],
  ['/ventas', 'Ventas y reservas', TODOS, <Ventas />],
  ['/clientes', 'Clientes', TODOS, <Personas tipo="clientes" />],
  ['/proveedores', 'Proveedores', GESTION, <Personas tipo="proveedores" />],
  ['/reportes', 'Reportes PDF', GESTION, <Reportes />],
]

export default function App() {
  const { user, logout, toast, s } = useStore()
  if (!user) return <Login />
  const permitidas = RUTAS.filter(r => r[2].includes(user.rol))
  const nAlertas = s.productos.filter(p => p.activo && stockDe(s, p.id) <= p.minimo).length +
    s.lotes.filter(l => l.cant > 0 && dias(l.vence) <= 30).length
  return (
    <div className="app">
      <aside>
        <h1>FarmaGest</h1>
        <nav>
          {permitidas.map(([to, txt]) => (
            <NavLink key={to} to={to} end>{txt}{to === '/alertas' && nAlertas > 0 && <b className="pill">{nAlertas}</b>}</NavLink>
          ))}
        </nav>
        <div className="user"><span>{user.nombre}<small>{user.rol}</small></span><button onClick={logout}>Salir</button></div>
      </aside>
      <main>
        <Routes>
          {permitidas.map(([to, , , el]) => <Route key={to} path={to} element={el} />)}
          <Route path="*" element={<Navigate to={permitidas[0][0]} />} />
        </Routes>
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
