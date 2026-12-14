import { Link } from 'react-router-dom'
import { useStore, stockDe, dias } from '../store'

export default function Alertas() {
  const { s } = useStore()
  const bajos = s.productos.filter(p => p.activo && stockDe(s, p.id) <= p.minimo)
  const lotes = s.lotes.filter(l => l.cant > 0 && dias(l.vence) <= 30).sort((a, b) => a.vence.localeCompare(b.vence))
  return (
    <>
      <div className="head"><div><h2>Alertas</h2><p className="sub">Reponga o retire estos productos</p></div></div>
      <div className="grid g2">
        <div className="card"><h3>Stock bajo ({bajos.length})</h3>
          {bajos.map(p => <div className="line" key={p.id}><span>{p.nombre}<small className="sub"> · mínimo {p.minimo}</small></span><span className="badge bad">{stockDe(s, p.id)} disp.</span></div>)}
          {!bajos.length && <p className="empty">Todo el stock está sobre el mínimo.</p>}
          <Link to="/inventario">Registrar entrada de lote</Link></div>
        <div className="card"><h3>Vencidos y por vencer ({lotes.length})</h3>
          {lotes.map(l => <div className="line" key={l.id}><span>{s.productos.find(p => p.id === l.pid)?.nombre}<small className="sub"> · {l.codigo} · {l.cant} u.</small></span>
            <span className={'badge ' + (dias(l.vence) < 0 ? 'bad' : 'warn')}>{dias(l.vence) < 0 ? 'Vencido' : `${dias(l.vence)} días`}</span></div>)}
          {!lotes.length && <p className="empty">No hay lotes próximos a vencer.</p>}</div>
      </div>
    </>
  )
}
