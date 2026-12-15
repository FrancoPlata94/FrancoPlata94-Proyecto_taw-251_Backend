import { useState } from 'react'
import Login from './pages/Login'
import Catalogo from './pages/Catalogo'

export default function Portal() {
  const [ver, setVer] = useState('catalogo') // catalogo | login
  return (
    <>
      {ver === 'catalogo' ? (
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: 20 }}>
          <Catalogo publico onLogin={() => setVer('login')} />
        </div>
      ) : (
        <div>
          <div style={{ padding: '14px 20px' }}>
            <button className="btn sec" onClick={() => setVer('catalogo')}>← Volver al catálogo</button>
          </div>
          <Login />
        </div>
      )}
    </>
  )
}
