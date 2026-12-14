import { createContext, useContext, useState } from 'react'

export const bs = n => 'Bs ' + Number(n).toFixed(2)
const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
export const fechaEn = n => { const d = hoy(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
export const dias = f => Math.round((new Date(f + 'T00:00') - hoy()) / 864e5)
const uid = () => Math.random().toString(36).slice(2, 8)

export const ROLES = ['Dueño', 'Regente', 'Farmacéutico']
export const stockDe = (s, pid) => s.lotes.filter(l => l.pid === pid && dias(l.vence) >= 0).reduce((a, l) => a + l.cant, 0)

const categorias = ['Analgésicos', 'Antibióticos', 'Vitaminas', 'Cuidado personal', 'Primeros auxilios']
const productos = [
  ['Paracetamol 500 mg', 0, 1.5, 40], ['Ibuprofeno 400 mg', 0, 2.2, 30], ['Amoxicilina 500 mg', 1, 4.5, 25],
  ['Azitromicina 500 mg', 1, 9, 15], ['Vitamina C 1 g', 2, 3, 20], ['Complejo B', 2, 5.5, 15],
  ['Alcohol 70° 250 ml', 4, 12, 10], ['Gasa estéril', 4, 2, 30], ['Protector solar FPS 50', 3, 68, 5], ['Jabón antibacterial', 3, 14, 8],
].map((p, i) => ({ id: 'p' + (i + 1), nombre: p[0], cat: categorias[p[1]], precio: p[2], minimo: p[3] / 2, activo: true }))
// [producto, código, cantidad, días hasta vencer]
const lotes = [
  [0, 'L-2301', 80, 240], [1, 'L-2302', 18, 60], [2, 'L-2303', 12, 20], [2, 'L-2304', 40, 300], [3, 'L-2305', 22, 150],
  [4, 'L-2306', 9, 12], [5, 'L-2307', 35, 200], [6, 'L-2308', 5, 90], [7, 'L-2309', 60, 400], [8, 'L-2310', 14, 28], [9, 'L-2311', 6, -3],
].map((l, i) => ({ id: 'l' + i, pid: productos[l[0]].id, codigo: l[1], cant: l[2], vence: fechaEn(l[3]), proveedorId: 'v' + (1 + (i % 3)) }))
const clientes = [
  { id: 'c1', nombre: 'María Quispe', telefono: '71234567', doc: '5123456 LP' },
  { id: 'c2', nombre: 'Carlos Mamani', telefono: '76543210', doc: '4098765 LP' },
  { id: 'c3', nombre: 'Lucía Flores', telefono: '68881234', doc: '6012345 LP' },
]
const proveedores = [
  { id: 'v1', nombre: 'Droguería Boliviana', telefono: '22411100', doc: 'Analgésicos, vitaminas' },
  { id: 'v2', nombre: 'Distribuidora Andina', telefono: '22455500', doc: 'Antibióticos' },
  { id: 'v3', nombre: 'Insumos Médicos SRL', telefono: '22499900', doc: 'Primeros auxilios, cuidado personal' },
]
const ventas = Array.from({ length: 7 }, (_, d) => [0, 1, 2].map(j => {
  const items = [0, 1].map(k => { const p = productos[(d * 3 + j + k * 2) % productos.length]; return { pid: p.id, nombre: p.nombre, cant: 1 + ((d + j + k) % 4), precio: p.precio } })
  return { id: `V-${d}${j}`, fecha: fechaEn(-d), clienteId: clientes[(d + j) % 3].id, items, total: items.reduce((a, i) => a + i.cant * i.precio, 0), estado: 'Pagada' }
})).flat()

const Ctx = createContext()
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [s, setS] = useState({ categorias, productos, lotes, clientes, proveedores, ventas, movimientos: [] })
  const [user, setUser] = useState(null)
  const [toast, setToast] = useState('')
  const notify = m => { setToast(m); setTimeout(() => setToast(''), 2500) }
  const up = (k, fn) => setS(p => ({ ...p, [k]: fn(p[k]) }))

  const api = {
    s, user, toast, notify,
    login: (nombre, rol) => setUser({ nombre, rol }),
    logout: () => setUser(null),
    addCategoria: c => up('categorias', a => (a.includes(c) ? a : [...a, c])),
    addProducto: p => { up('productos', a => [...a, { ...p, id: 'p' + uid(), activo: true }]); notify('Producto registrado') },
    updProducto: p => { up('productos', a => a.map(x => (x.id === p.id ? { ...x, ...p } : x))); notify('Cambios guardados') },
    toggleProducto: id => up('productos', a => a.map(x => (x.id === id ? { ...x, activo: !x.activo } : x))),
    addPersona: (tipo, p) => { up(tipo, a => [...a, { ...p, id: uid() }]); notify('Registro guardado') },
    addLote: (pid, l) => setS(p => ({
      ...p, lotes: [...p.lotes, { ...l, id: 'l' + uid(), pid }],
      movimientos: [{ fecha: fechaEn(0), tipo: 'Entrada', pid, cant: l.cant, ref: l.codigo }, ...p.movimientos],
    })),
    // Venta o reserva. Las ventas descuentan stock por lote (primero vence, primero sale).
    vender(items, clienteId, reserva = false, reservaId) {
      if (reserva) {
        setS(p => ({ ...p, ventas: [{ id: 'R-' + uid(), fecha: fechaEn(0), clienteId, items, total: items.reduce((a, i) => a + i.cant * i.precio, 0), estado: 'Reservada' }, ...p.ventas] }))
        return null
      }
      const ls = s.lotes.map(l => ({ ...l })), movs = []
      for (const it of items) {
        let falta = it.cant
        for (const l of ls.filter(l => l.pid === it.pid && l.cant > 0 && dias(l.vence) >= 0).sort((a, b) => a.vence.localeCompare(b.vence))) {
          const t = Math.min(l.cant, falta); l.cant -= t; falta -= t
          if (!falta) break
        }
        if (falta) return `Stock insuficiente de ${it.nombre}`
        movs.push({ fecha: fechaEn(0), tipo: 'Salida', pid: it.pid, cant: it.cant, ref: 'Venta' })
      }
      const total = items.reduce((a, i) => a + i.cant * i.precio, 0)
      setS(p => ({
        ...p, lotes: ls, movimientos: [...movs, ...p.movimientos],
        ventas: reservaId
          ? p.ventas.map(v => (v.id === reservaId ? { ...v, estado: 'Pagada', fecha: fechaEn(0) } : v))
          : [{ id: 'V-' + uid(), fecha: fechaEn(0), clienteId, items, total, estado: 'Pagada' }, ...p.ventas],
      }))
      return null
    },
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
