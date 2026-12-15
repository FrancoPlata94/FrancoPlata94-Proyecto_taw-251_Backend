import { useEffect, useState } from 'react'
import { api } from '../api'

const COLOR = { ingreso: '', salida: 'warn', fallido: 'bad' }

export default function LogAcceso() {
  const [filas, setFilas] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api.get('/log-acceso?limite=100').then(setFilas).catch(e => setError(e.message)) }, [])

  if (error) return <p className="err">{error}</p>
  if (!filas) return <p className="empty">Cargando…</p>
  return (
    <>
      <div className="head"><div><h2>Log de acceso</h2><p className="sub">Últimos {filas.length} eventos de ingreso, salida e intentos fallidos</p></div></div>
      <div className="card">
        <table>
          <thead><tr><th>Usuario</th><th>Evento</th><th>IP</th><th>Navegador</th><th>Fecha y hora</th></tr></thead>
          <tbody>
            {filas.map(l => (
              <tr key={l.id}><td>{l.usuario}</td><td><span className={'badge ' + COLOR[l.evento]}>{l.evento}</span></td>
                <td className="mono">{l.ip}</td><td className="cut" title={l.navegador}>{l.navegador}</td><td>{new Date(l.fecha).toLocaleString('es-BO')}</td></tr>
            ))}
            {!filas.length && <tr><td colSpan="5" className="empty">Sin registros todavía.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
