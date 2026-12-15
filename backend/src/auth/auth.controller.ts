import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Publico } from '../common/roles';
import { Payload, UsuarioActual } from '../common/usuario-actual';
import { datosCliente } from '../common/utilidades';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { FortalezaDto, LoginDto, OlvidePasswordDto, RegistroDto, RestablecerPasswordDto, VerificarCodigoDto } from './dto/auth.dto';
import { evaluarPassword } from './password';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService, private captcha: CaptchaService) {}

  @Publico() @Get('captcha')
  obtenerCaptcha() { return this.captcha.obtenerConfig(); }

  /** Para mostrar el medidor débil / intermedio / fuerte mientras el usuario escribe */
  @Publico() @Post('fortaleza')
  fortaleza(@Body() dto: FortalezaDto) { return evaluarPassword(dto.password); }

  @Publico() @Post('registro')
  registro(@Body() dto: RegistroDto) { return this.auth.registrar(dto); }

  @Publico() @HttpCode(200) @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    const { ip, navegador } = datosCliente(req);
    return this.auth.login(dto, ip, navegador);
  }

  @ApiBearerAuth() @Post('logout')
  logout(@UsuarioActual() u: Payload, @Req() req: Request) {
    const { ip, navegador } = datosCliente(req);
    return this.auth.salir(u.email, ip, navegador);
  }

  @ApiBearerAuth() @Get('perfil')
  perfil(@UsuarioActual() u: Payload) { return u; }

  @Publico() @Post('olvide-password')
  olvide(@Body() dto: OlvidePasswordDto) { return this.auth.olvidePassword(dto.email); }

  @Publico() @Post('verificar-codigo')
  verificar(@Body() dto: VerificarCodigoDto) { return this.auth.verificarCodigo(dto); }

  @Publico() @Post('restablecer-password')
  restablecer(@Body() dto: RestablecerPasswordDto) { return this.auth.restablecerPassword(dto); }
}
