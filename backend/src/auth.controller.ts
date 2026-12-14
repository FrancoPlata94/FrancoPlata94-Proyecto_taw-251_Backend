import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common'

// Demo: usuarios en memoria. En la versión final: base de datos + JWT + hash de contraseñas.
const USUARIOS = [
  { email: 'dueno@farmacia.bo', password: '123456', rol: 'Dueño' },
  { email: 'regente@farmacia.bo', password: '123456', rol: 'Regente' },
  { email: 'farma@farmacia.bo', password: '123456', rol: 'Farmacéutico' },
]

@Controller('auth')
export class AuthController {
  @Post('login')
  login(@Body() b: { email: string; password: string }) {
    const u = USUARIOS.find(x => x.email === b.email && x.password === b.password)
    if (!u) throw new UnauthorizedException('Credenciales incorrectas')
    return { token: 'demo-token', rol: u.rol, email: u.email }
  }
}
