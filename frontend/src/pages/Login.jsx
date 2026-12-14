import { useState } from 'react'
import { useStore, ROLES } from '../store'

export default function Login() {
  const { login } = useStore()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [rol, setRol] = useState('Regente')
  const [modo, setModo] = useState('login') // login | recuperar
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const enviar = e => {
    e.preventDefault()
    if (modo === 'recuperar') { setInfo(`Si ${email} está registrado, recibirá un enlace para restablecer la contraseña.`); return }
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Escriba un correo válido')
    if (pass.length < 6) return setErr('La contraseña debe tener al menos 6 caracteres')
    login(email.split('@')[0], rol)
  }
  return (
    <div className="login">
      <div className="art">
        <h1>Control de farmacia, sin cuadernos.</h1>
        <p>Inventario por lote, alertas de vencimiento y ventas en un solo lugar.</p>
      </div>
      <form className="form" onSubmit={enviar}>
        <h2>{modo === 'login' ? 'Iniciar sesión' : 'Recuperar contraseña'}</h2>
        <label>Correo<input value={email} onChange={e => { setEmail(e.target.value); setErr('') }} placeholder="usuario@farmacia.bo" /></label>
        {modo === 'login' && <>
          <label>Contraseña<input type="password" value={pass} onChange={e => { setPass(e.target.value); setErr('') }} /></label>
          <label>Ingresar como (demo)<select value={rol} onChange={e => setRol(e.target.value)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
        </>}
        {err && <span className="err">{err}</span>}
        {info && <span className="sub">{info}</span>}
        <button className="btn">{modo === 'login' ? 'Entrar' : 'Enviar enlace'}</button>
        <button type="button" className="btn sec" onClick={() => { setModo(modo === 'login' ? 'recuperar' : 'login'); setErr(''); setInfo('') }}>
          {modo === 'login' ? '¿Olvidó su contraseña?' : 'Volver a iniciar sesión'}
        </button>
      </form>
    </div>
  )
}
