import { useState } from 'react'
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
  const [preview, setPreview] = useState(null) // { titulo, url, ruta, nombre }
  const [cargando, setCargando] = useState('')

  const descargar = async (ruta, nombre) => {
    try { await api.descargar(`/reportes/${ruta}`, nombre); notify('Reporte generado') }
    catch (e) { notify(e.message) }
  }

  const ver = async (titulo, ruta) => {
    setCargando(ruta)
    try {
      if (preview?.url) preview.liberar()
      const { url, liberar } = await api.blobUrl(`/reportes/${ruta}`)
      setPreview({ titulo, ruta, nombre: `${ruta}.pdf`, url, liberar })
    } catch (e) { notify(e.message) }
    finally { setCargando('') }
  }

  const cerrar = () => { if (preview?.url) preview.liberar(); setPreview(null) }

  return (
    <>
      <div className="head"><div><h2>Reportes PDF</h2><p className="sub">Previsualiza el reporte o descárgalo en PDF</p></div></div>
      <div className="grid g2">{REPORTES.map(([t, d, ruta]) => (
        <div className="card" key={t}>
          <h3>{t}</h3>
          <p className="sub">{d}</p>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => ver(t, ruta)} disabled={cargando === ruta}>{cargando === ruta ? 'Cargando…' : 'Previsualizar'}</button>
            <button className="btn sec" onClick={() => descargar(ruta, `${ruta}.pdf`)}>Descargar PDF</button>
          </div>
        </div>
      ))}</div>

      {preview && (
        <div className="card">
          <div className="head" style={{ marginBottom: 12 }}>
            <div><h3>Vista previa: {preview.titulo}</h3><p className="sub">Así se verá el PDF antes de descargarlo.</p></div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn sec" onClick={() => descargar(preview.ruta, preview.nombre)}>Descargar</button>
              <button className="btn sec" onClick={cerrar}>Cerrar</button>
            </div>
          </div>
          <iframe title={`Vista previa ${preview.titulo}`} src={preview.url} style={{ width: '100%', height: 560, border: '1px solid #d7e6df', borderRadius: 10, background: '#f7faf9' }} />
        </div>
      )}
    </>
  )
}
