import { createContext, useContext, useEffect, useState } from 'react'
import { api, setToken, sesion } from './api'

// ---------- Utilidades compartidas por las páginas ----------
export const ROLES = ['Dueño', 'Regente', 'Farmacéutico']
export const bs = n => 'Bs ' + Number(n).toFixed(2)
const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
export const dias = f => Math.round((new Date(f + 'T00:00') - hoy()) / 864e5)
export const stockDe = (s, pid) => s.productos.find(p => p.id === pid)?.stock ?? 0

// ---------- Del formato del backend al formato que usan las páginas ----------
const aProducto = p => ({ id: p.id, nombre: p.nombre, cat: p.categoria.nombre, categoriaId: p.categoriaId, precio: p.precio, minimo: p.stockMinimo, activo: p.activo, stock: p.stock })
const aLote = l => ({ id: l.id, pid: l.productoId, codigo: l.codigo, cant: l.cantidad, vence: l.vence, proveedorId: l.proveedorId })
const aMovimiento = m => ({ fecha: m.fecha.slice(0, 10), tipo: m.tipo, pid: m.productoId, cant: m.cantidad, ref: m.referencia })
const aVenta = v => ({
  id: v.id, fecha: v.fecha, clienteId: v.clienteId, total: v.total, estado: v.estado,
  items: v.detalles.map(d => ({ pid: d.productoId, nombre: d.producto.nombre, cant: d.cantidad, precio: d.precioUnitario })),
})
const aCliente = c => ({ id: c.id, nombre: c.nombre, telefono: c.telefono ?? '', doc: c.ci ?? '', activo: c.activo })
const aProveedor = p => ({ id: p.id, nombre: p.nombre, telefono: p.telefono ?? '', doc: p.suministra ?? '', activo: p.activo })

/** Quita los campos vacíos para que el backend no los valide como texto inválido */
const sinVacios = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v != null))

const VACIO = { categorias: [], productos: [], lotes: [], clientes: [], proveedores: [], ventas: [], movimientos: [] }
const Ctx = createContext()
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [s, setS] = useState(VACIO)
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('user') || 'null'))
  const [listo, setListo] = useState(false)   // true cuando terminó la primera carga
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const notify = m => { setToast(m); setTimeout(() => setToast(''), 3000) }

  /** Cierra la sesión solo en este navegador (el aviso al servidor lo hace logout) */
  const cerrarLocal = () => {
    setToken(null); sessionStorage.removeItem('user')
    setUser(null); setS(VACIO); setListo(false); setError('')
  }
  sesion.alVencer = () => { cerrarLocal(); notify('Su sesión venció. Inicie sesión nuevamente') }

  /** Pide al backend todos los datos. El Farmacéutico no tiene permiso para ver proveedores. */
  const cargar = async rol => {
    try {
      const [categorias, productos, lotes, clientes, proveedores, ventas, movimientos] = await Promise.all([
        api.get('/categorias'), api.get('/productos'), api.get('/inventario/lotes'), api.get('/clientes'),
        rol === 'Farmacéutico' ? [] : api.get('/proveedores'), api.get('/ventas'), api.get('/inventario/movimientos'),
      ])
      setS({
        categorias, productos: productos.map(aProducto), lotes: lotes.map(aLote), clientes: clientes.map(aCliente),
        proveedores: proveedores.map(aProveedor), ventas: ventas.map(aVenta), movimientos: movimientos.map(aMovimiento),
      })
      setError(''); setListo(true)
    } catch (e) { setError(e.message) }
  }

  useEffect(() => { if (user) cargar(user.rol) }, [user])

  /** Ejecuta una acción, recarga los datos y devuelve null (éxito) o el mensaje de error */
  const hacer = async (accion, mensajeOk) => {
    try {
      await accion()
      await cargar(user.rol)
      if (mensajeOk) notify(mensajeOk)
      return null
    } catch (e) { notify(e.message); return e.message }
  }

  const api_ = {
    s, user, listo, error, toast, notify, recargar: () => cargar(user.rol),

    // ----- sesión -----
    async entrar(email, password, captchaId, captchaTexto) {
      const r = await api.post('/auth/login', { email, password, captchaId, captchaTexto })
      setToken(r.token); sessionStorage.setItem('user', JSON.stringify(r.usuario)); setUser(r.usuario)
    },
    async logout() { try { await api.post('/auth/logout') } catch { /* igual se cierra */ } cerrarLocal() },

    // ----- productos y categorías -----
    addProducto: p => hacer(() => api.post('/productos', { nombre: p.nombre, categoriaId: +p.categoriaId, precio: +p.precio, stockMinimo: +p.minimo }), 'Producto registrado'),
    updProducto: p => hacer(() => api.patch(`/productos/${p.id}`, { nombre: p.nombre, categoriaId: +p.categoriaId, precio: +p.precio, stockMinimo: +p.minimo }), 'Cambios guardados'),
    toggleProducto: p => hacer(() => (p.activo ? api.del(`/productos/${p.id}`) : api.patch(`/productos/${p.id}/activar`)), p.activo ? 'Producto desactivado' : 'Producto activado'),
    addCategoria: nombre => hacer(() => api.post('/categorias', { nombre }), 'Categoría agregada'),

    // ----- clientes y proveedores -----
    addPersona: (tipo, f) => hacer(() => api.post(`/${tipo}`, sinVacios(tipo === 'clientes'
      ? { nombre: f.nombre, telefono: f.telefono, ci: f.doc } : { nombre: f.nombre, telefono: f.telefono, suministra: f.doc })), 'Registro guardado'),
    togglePersona: (tipo, p) => hacer(() => (p.activo ? api.del(`/${tipo}/${p.id}`) : api.patch(`/${tipo}/${p.id}/activar`)), p.activo ? 'Registro desactivado' : 'Registro activado'),

    // ----- inventario -----
    addLote: (pid, l) => hacer(() => api.post('/inventario/lotes', sinVacios({ productoId: pid, codigo: l.codigo, cantidad: +l.cant, vence: l.vence, proveedorId: l.proveedorId ? +l.proveedorId : '' })), 'Entrada registrada'),

    // ----- ventas y reservas -----
    vender: (items, clienteId, reserva = false) => hacer(() => api.post('/ventas', sinVacios({
      clienteId: clienteId ? +clienteId : '', reserva, items: items.map(i => ({ productoId: i.pid, cantidad: i.cant })),
    })), reserva ? 'Reserva registrada' : 'Venta registrada'),
    entregar: id => hacer(() => api.patch(`/ventas/${id}/entregar`), 'Reserva entregada'),
    anular: id => hacer(() => api.patch(`/ventas/${id}/anular`), 'Reserva anulada'),
  }
  return <Ctx.Provider value={api_}>{children}</Ctx.Provider>
}
