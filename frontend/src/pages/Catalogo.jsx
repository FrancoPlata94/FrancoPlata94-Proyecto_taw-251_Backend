import { useMemo, useState } from 'react'
import { useStore, bs } from '../store'

const FOTO = 'https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&w=1200&q=70'

export default function Catalogo() {
  const { s } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('todas')

  const productos = useMemo(() => s.productos.filter(p => p.activo), [s.productos])
  const categorias = useMemo(() => ['todas', ...new Set(productos.map(p => p.cat))], [productos])
  const visibles = productos.filter(p =>
    p.nombre.toLowerCase().includes(q.toLowerCase()) && (cat === 'todas' || p.cat === cat)
  )

  return (
    <>
      <div className="card hero">
        <div className="hero-copy">
          <h2>Catálogo de la farmacia</h2>
          <p>Consulta los productos disponibles y su precio. Para comprar o reservar, acércate a la farmacia o contáctanos.</p>
          <div className="hero-stats">
            <div className="hero-stat"><span>{productos.length}</span>Productos</div>
            <div className="hero-stat"><span>{productos.filter(p => p.stock > 0).length}</span>En existencia</div>
          </div>
        </div>
        <div className="hero-img" style={{ backgroundImage: `linear-gradient(180deg,rgba(15,92,77,.05),rgba(15,92,77,.25)), url('${FOTO}')` }} aria-hidden="true" />
      </div>

      <div className="card">
        <div className="bar">
          <input placeholder="Buscar medicamento o producto" value={q} onChange={e => setQ(e.target.value)} />
          <select value={cat} onChange={e => setCat(e.target.value)}>
            {categorias.map(c => <option key={c} value={c}>{c === 'todas' ? 'Todas las categorías' : c}</option>)}
          </select>
        </div>
        <p className="sub" style={{ marginTop: 0 }}>{visibles.length} producto(s) encontrado(s)</p>

        <div className="catalogo-grid">
          {visibles.map(p => {
            const disp = p.stock > 0
            return (
              <div key={p.id} className="card catalogo-item">
                <div className="catalogo-top">
                  <span className="badge">{p.cat}</span>
                  <span className={'badge ' + (disp ? '' : 'bad')}>{disp ? 'En existencia' : 'Agotado'}</span>
                </div>
                <h3 style={{ marginTop: 10 }}>{p.nombre}</h3>
                <p className="catalogo-precio">{bs(p.precio)}</p>
                <p className="sub" style={{ margin: 0 }}>{disp ? `Stock disponible: ${p.stock}` : 'Sin stock por el momento'}</p>
              </div>
            )
          })}
          {!visibles.length && <p className="empty">No se encontraron productos con ese filtro.</p>}
        </div>
      </div>
    </>
  )
}
