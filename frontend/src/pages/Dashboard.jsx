import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { api } from '../api'
import { bs } from '../store'

const HERO = 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=80'

export default function Dashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/estadisticas/resumen'), api.get('/estadisticas/ventas-por-dia'), api.get('/estadisticas/mas-vendidos')])
      .then(([resumen, porDia, top]) => setD({ resumen, porDia: porDia.map(x => ({ ...x, dia: x.dia.slice(5) })), top }))
      .catch(e => setError(e.message))
  }, [])

  if (error) return <p className="err">{error}</p>
  if (!d) return <p className="empty">Cargando…</p>
  const { resumen: r, porDia, top } = d
  return (
    <>
      <div className="card hero">
        <div className="hero-copy">
          <h2>Panel de control</h2>
          <p>Resumen de tu farmacia: ventas, stock y alertas de vencimiento en un solo vistazo.</p>
          <div className="hero-stats">
            <div className="hero-stat"><span>{bs(r.ventasHoy)}</span>Ventas de hoy</div>
            <div className="hero-stat"><span>{r.bajoStock}</span>Con bajo stock</div>
          </div>
        </div>
        <div className="hero-img" style={{ backgroundImage: `linear-gradient(180deg,rgba(15,92,77,.05),rgba(15,92,77,.25)), url('${HERO}')` }} aria-hidden="true" />
      </div>

      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card kpi ok"><span>Ventas de hoy</span><strong>{bs(r.ventasHoy)}</strong></div>
        <div className="card kpi ok"><span>Ventas de la semana</span><strong>{bs(r.ventasSemana)}</strong></div>
        <div className="card kpi bad"><span>Productos con bajo stock</span><strong>{r.bajoStock}</strong></div>
        <div className="card kpi warn"><span>Lotes por vencer (30 días)</span><strong>{r.porVencer}</strong></div>
      </div>
      <div className="grid g2">
        <div className="card"><h3>Ventas por día (Bs)</h3>
          <ResponsiveContainer width="100%" height={260}><BarChart data={porDia}><CartesianGrid stroke="#e3ece8" vertical={false} /><XAxis dataKey="dia" /><YAxis /><Tooltip /><Bar dataKey="total" fill="#1a7a62" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        <div className="card"><h3>Productos más vendidos (unidades)</h3>
          {top.length ? <ResponsiveContainer width="100%" height={260}><BarChart data={top} layout="vertical" margin={{ left: 40 }}><XAxis type="number" /><YAxis type="category" dataKey="nombre" width={130} /><Tooltip /><Bar dataKey="cantidad" fill="#e3a11a" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer>
            : <p className="empty">Aún no hay ventas registradas.</p>}</div>
      </div>
    </>
  )
}
