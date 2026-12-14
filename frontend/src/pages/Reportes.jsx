import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useStore, stockDe, dias, bs } from '../store'

export default function Reportes() {
  const { s, notify } = useStore()
  const nom = id => s.productos.find(p => p.id === id)?.nombre
  const pdf = (titulo, cols, filas, archivo) => {
    const d = new jsPDF()
    d.setFontSize(16); d.text(`FarmaGest – ${titulo}`, 14, 16)
    d.setFontSize(10); d.text(`Generado el ${new Date().toLocaleDateString('es-BO')}`, 14, 22)
    autoTable(d, { head: [cols], body: filas, startY: 28, headStyles: { fillColor: [15, 92, 77] } })
    d.save(archivo); notify('Reporte generado')
  }
  const REPORTES = [
    ['Ventas', 'Todas las ventas pagadas con su total', () => pdf('Reporte de ventas', ['N.º', 'Fecha', 'Total'], s.ventas.filter(v => v.estado === 'Pagada').map(v => [v.id, v.fecha, bs(v.total)]), 'ventas.pdf')],
    ['Inventario', 'Stock disponible por producto', () => pdf('Reporte de inventario', ['Producto', 'Categoría', 'Stock', 'Mínimo'], s.productos.map(p => [p.nombre, p.cat, stockDe(s, p.id), p.minimo]), 'inventario.pdf')],
    ['Próximos a vencer', 'Lotes vencidos o que vencen en 30 días', () => pdf('Productos próximos a vencer', ['Producto', 'Lote', 'Cantidad', 'Vence'], s.lotes.filter(l => l.cant > 0 && dias(l.vence) <= 30).map(l => [nom(l.pid), l.codigo, l.cant, l.vence]), 'por-vencer.pdf')],
    ['Bajo stock', 'Productos bajo el mínimo definido', () => pdf('Productos con bajo stock', ['Producto', 'Stock', 'Mínimo'], s.productos.filter(p => stockDe(s, p.id) <= p.minimo).map(p => [p.nombre, stockDe(s, p.id), p.minimo]), 'bajo-stock.pdf')],
  ]
  return (
    <>
      <div className="head"><div><h2>Reportes PDF</h2><p className="sub">Se descargan al instante</p></div></div>
      <div className="grid g2">{REPORTES.map(([t, d, fn]) => (
        <div className="card" key={t}><h3>{t}</h3><p className="sub">{d}</p><button className="btn" style={{ marginTop: 12 }} onClick={fn}>Descargar PDF</button></div>
      ))}</div>
    </>
  )
}
