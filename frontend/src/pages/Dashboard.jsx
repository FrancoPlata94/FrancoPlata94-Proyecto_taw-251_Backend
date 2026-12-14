import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useStore, stockDe, dias, fechaEn, bs } from '../store'

export default function Dashboard() {
  const { s } = useStore()
  const pagadas = s.ventas.filter(v => v.estado === 'Pagada')
  const porDia = Array.from({ length: 7 }, (_, i) => {
    const f = fechaEn(i - 6)
    return { dia: f.slice(5), total: +pagadas.filter(v => v.fecha === f).reduce((a, v) => a + v.total, 0).toFixed(2) }
  })
  const conteo = {}
  pagadas.forEach(v => v.items.forEach(i => { conteo[i.nombre] = (conteo[i.nombre] || 0) + i.cant }))
  const top = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nombre, cant]) => ({ nombre, cant }))
  const bajos = s.productos.filter(p => p.activo && stockDe(s, p.id) <= p.minimo).length
  const porVencer = s.lotes.filter(l => l.cant > 0 && dias(l.vence) >= 0 && dias(l.vence) <= 30).length
  const hoy = pagadas.filter(v => v.fecha === fechaEn(0)).reduce((a, v) => a + v.total, 0)
  return (
    <>
      <div className="head"><div><h2>Dashboard</h2><p className="sub">Resumen de los últimos 7 días</p></div></div>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card kpi ok"><span>Ventas de hoy</span><strong>{bs(hoy)}</strong></div>
        <div className="card kpi ok"><span>Ventas de la semana</span><strong>{bs(porDia.reduce((a, d) => a + d.total, 0))}</strong></div>
        <div className="card kpi bad"><span>Productos con bajo stock</span><strong>{bajos}</strong></div>
        <div className="card kpi warn"><span>Lotes por vencer (30 días)</span><strong>{porVencer}</strong></div>
      </div>
      <div className="grid g2">
        <div className="card"><h3>Ventas por día (Bs)</h3>
          <ResponsiveContainer width="100%" height={260}><BarChart data={porDia}><CartesianGrid stroke="#dfe5df" vertical={false} /><XAxis dataKey="dia" /><YAxis /><Tooltip /><Bar dataKey="total" fill="#0f5c4d" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        <div className="card"><h3>Productos más vendidos (unidades)</h3>
          <ResponsiveContainer width="100%" height={260}><BarChart data={top} layout="vertical" margin={{ left: 40 }}><XAxis type="number" /><YAxis type="category" dataKey="nombre" width={130} /><Tooltip /><Bar dataKey="cant" fill="#c98a0b" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div>
      </div>
    </>
  )
}
