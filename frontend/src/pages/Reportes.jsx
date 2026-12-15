import { api } from '../api'
import { useStore } from '../store'

// Los PDF los genera el backend (módulo reportes)
const REPORTES = [
  ['Ventas', 'Todas las ventas pagadas con su total', 'ventas'],
  ['Inventario', 'Stock disponible por producto', 'inventario'],
  ['Próximos a vencer', 'Lotes vencidos o que vencen en 30 días', 'por-vencer'],
  ['Bajo stock', 'Productos bajo el mínimo definido', 'bajo-stock'],
]

export default function Reportes() {
  const { notify } = useStore()
  const descargar = async ruta => {
    try { await api.descargar(`/reportes/${ruta}`, `${ruta}.pdf`); notify('Reporte generado') }
    catch (e) { notify(e.message) }
  }
  return (
    <>
      <div className="head"><div><h2>Reportes PDF</h2><p className="sub">Se descargan al instante</p></div></div>
      <div className="grid g2">{REPORTES.map(([t, d, ruta]) => (
        <div className="card" key={t}><h3>{t}</h3><p className="sub">{d}</p><button className="btn" style={{ marginTop: 12 }} onClick={() => descargar(ruta)}>Descargar PDF</button></div>
      ))}</div>
    </>
  )
}
