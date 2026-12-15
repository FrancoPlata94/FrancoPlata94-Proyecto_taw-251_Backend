import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'

const COLOR = { 'débil': '#d94a3a', intermedio: '#d08a00', fuerte: '#1a7a62' }

function Medidor({ password }) {
  const [r, setR] = useState(null)
  useEffect(() => {
    if (!password) return setR(null)
    const t = setTimeout(() => api.post('/auth/fortaleza', { password }).then(setR).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [password])
  if (!r) return null
  return (
    <div className="meter">
      <div><i style={{ width: `${r.puntos * 20}%`, background: COLOR[r.nivel] }} /></div>
      <small style={{ color: COLOR[r.nivel] }}>Contraseña {r.nivel}{r.faltantes.length > 0 ? ` · falta: ${r.faltantes.join(', ')}` : ' · segura'}</small>
    </div>
  )
}

export default function Login({ onVolver }) {
  const { entrar } = useStore()
  const [modo, setModo] = useState('login') // login | registro | olvide | restablecer
  const [f, setF] = useState({ nombre: '', email: '', password: '', captcha: '', codigo: '' })
  const [captcha, setCaptcha] = useState(null)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = k => e => { setF({ ...f, [k]: e.target.value }); setErr('') }

  useEffect(() => { api.get('/auth/captcha').then(setCaptcha).catch(() => {}) }, [])

  useEffect(() => {
    if (!captcha?.siteKey) return
    const id = 'cf-turnstile-script'
    const render = () => {
      const el = document.getElementById('turnstile-box')
      if (el && window.turnstile) { el.innerHTML = ''; window.turnstile.render(el, { sitekey: captcha.siteKey, callback: t => setF(x => ({ ...x, captcha: t })) }) }
    }
    if (document.getElementById(id)) { if (window.turnstile) render(); else window._turnstileCb = render; return }
    window._turnstileCb = render
    const s = document.createElement('script')
    s.id = id; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=_turnstileCb'; s.async = true; s.defer = true
    document.body.appendChild(s)
  }, [captcha?.siteKey, modo])

  const cambiar = nuevo => { setModo(nuevo); setErr(''); setInfo(''); setF(x => ({ ...x, password: '', captcha: '', codigo: '' })) }
  const correoValido = /^\S+@\S+\.\S+$/.test(f.email)

  const enviar = async e => {
    e.preventDefault()
    if (!correoValido) return setErr('Escriba un correo válido')
    if (modo === 'registro' && f.nombre.trim().length < 3) return setErr('El nombre debe tener al menos 3 letras')
    if ((modo === 'login' || modo === 'registro' || modo === 'restablecer') && f.password.length < 8) return setErr('La contraseña debe tener al menos 8 caracteres')
    if (modo === 'login' && captcha?.siteKey && !f.captcha) return setErr('Complete la verificación CAPTCHA')
    if (modo === 'restablecer' && !/^\d{6}$/.test(f.codigo)) return setErr('Ingrese el código de 6 dígitos que llegó a su correo')

    setEnviando(true)
    try {
      if (modo === 'login') await entrar(f.email, f.password, 'turnstile', f.captcha || 'dev')
      else if (modo === 'registro') {
        await api.post('/auth/registro', { nombre: f.nombre.trim(), email: f.email, password: f.password })
        cambiar('login'); setInfo('Cuenta creada. Ya puede iniciar sesión.')
      } else if (modo === 'olvide') {
        const r = await api.post('/auth/olvide-password', { email: f.email })
        setInfo(r.mensaje + ' Revise su correo e ingrese el código.')
        setModo('restablecer')
      } else {
        const r = await api.post('/auth/restablecer-password', { email: f.email, codigo: f.codigo, password: f.password })
        cambiar('login'); setInfo(r.mensaje)
      }
    } catch (e2) {
      setErr(e2.message)
      if (modo === 'login' && window.turnstile) { try { window.turnstile.reset() } catch {} setF(x => ({ ...x, captcha: '' })) }
    } finally { setEnviando(false) }
  }

  const titulos = { login: 'Iniciar sesión', registro: 'Crear cuenta', olvide: 'Recuperar contraseña', restablecer: 'Nueva contraseña' }
  const notas = {
    login: 'Accede para gestionar ventas, inventario y alertas.',
    registro: 'Crea tu cuenta. La contraseña debe ser segura.',
    olvide: 'Te enviaremos un código de 6 dígitos a tu correo.',
    restablecer: 'Ingresa el código que recibiste y tu nueva contraseña.',
  }
  return (
    <div className="login">
      <div className="art">
        {onVolver && <button className="login-volver" onClick={onVolver}>← Volver al catálogo</button>}
        <div className="brand">
          <div className="brand-mark">✚</div>
          <div><h1 style={{fontSize:28, margin:0}}>FarmaGest</h1><small>Gestión farmacéutica</small></div>
        </div>
        <h1>Tu farmacia, organizada y segura.</h1>
        <p>Controla inventario por lotes, vencimientos, ventas y usuarios desde un solo lugar, con acceso seguro para tu equipo.</p>
        <div className="login-feats">
          <span>📦 Inventario por lotes</span>
          <span>⏰ Alertas de vencimiento</span>
          <span>🔒 Acceso seguro</span>
        </div>
      </div>
      <div className="login-panel">
        <form className="form" onSubmit={enviar} noValidate>
          <h2>{titulos[modo]}</h2>
          <p className="form-note">{notas[modo]}</p>
          {modo === 'registro' && <label>Nombre completo<input value={f.nombre} onChange={set('nombre')} placeholder="Ej. Ana Pérez" /></label>}
          <label>Correo electrónico<input type="email" value={f.email} onChange={set('email')} placeholder="usuario@farmacia.bo" /></label>
          {(modo === 'login' || modo === 'registro' || modo === 'restablecer') && <label>{modo === 'restablecer' ? 'Nueva contraseña' : 'Contraseña'}<input type="password" value={f.password} onChange={set('password')} placeholder="••••••••" autoComplete={modo === 'login' ? 'current-password' : 'new-password'} /></label>}
          {(modo === 'registro' || modo === 'restablecer') && <Medidor password={f.password} />}
          {modo === 'restablecer' && <label>Código de 6 dígitos<input value={f.codigo} onChange={set('codigo')} inputMode="numeric" maxLength={6} placeholder="000000" /></label>}
          {modo === 'login' && captcha?.siteKey && <div className="captcha"><div id="turnstile-box" /></div>}
          {modo === 'login' && captcha && !captcha.siteKey && <span className="sub">CAPTCHA en modo desarrollo (sin clave configurada).</span>}
          {err && <span className="err" role="alert">{err}</span>}
          {info && <span className="sub" style={{color:'#15755f', background:'#eaf7f2', padding:'8px 10px', borderRadius:8}}>{info}</span>}
          <button className="btn" disabled={enviando}>{enviando ? 'Procesando…' : { login: 'Entrar', registro: 'Registrarme', olvide: 'Enviar código', restablecer: 'Cambiar contraseña' }[modo]}</button>
          {modo === 'login' ? <>
            <button type="button" className="btn sec" onClick={() => cambiar('registro')}>Crear una cuenta</button>
            <button type="button" className="btn sec" onClick={() => cambiar('olvide')}>¿Olvidó su contraseña?</button>
          </> : <button type="button" className="btn sec" onClick={() => cambiar('login')}>Volver a iniciar sesión</button>}
        </form>
      </div>
    </div>
  )
}
