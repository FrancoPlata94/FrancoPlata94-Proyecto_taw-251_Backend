// Cliente HTTP: todas las páginas hablan con el backend a través de este archivo.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

let token = sessionStorage.getItem('token')
export const setToken = t => {
  token = t
  t ? sessionStorage.setItem('token', t) : sessionStorage.removeItem('token')
}

// La tienda (store) asigna aquí qué hacer cuando el token vence
export const sesion = { alVencer: () => {} }

async function pedir(method, ruta, body, comoArchivo = false) {
  let r
  try {
    r = await fetch(BASE + ruta, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('No hay conexión con el servidor')
  }
  if (!r.ok) {
    const datos = await r.json().catch(() => ({}))
    if (r.status === 401 && token && !ruta.startsWith('/auth/login')) sesion.alVencer()
    // Nest devuelve "message" como texto o como lista (errores de validación)
    throw new Error([].concat(datos.message ?? 'Error del servidor').join('. '))
  }
  return comoArchivo ? r.blob() : r.json().catch(() => null)
}

export const api = {
  get: ruta => pedir('GET', ruta),
  post: (ruta, body = {}) => pedir('POST', ruta, body),
  patch: (ruta, body = {}) => pedir('PATCH', ruta, body),
  del: ruta => pedir('DELETE', ruta),
  /** Descarga un archivo (PDF) enviando el token */
  async descargar(ruta, nombre) {
    const blob = await pedir('GET', ruta, undefined, true)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = nombre
    a.click()
    URL.revokeObjectURL(a.href)
  },
  /** Obtiene un archivo (PDF) como URL para previsualizar en pantalla */
  async blobUrl(ruta) {
    const blob = await pedir('GET', ruta, undefined, true)
    const url = URL.createObjectURL(blob)
    return { url, liberar: () => URL.revokeObjectURL(url) }
  },
}
