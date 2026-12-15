import {
  BadRequestException, ConflictException, ForbiddenException, HttpException,
  Injectable, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { Repository } from 'typeorm';
import { LogAccesoService } from '../log-acceso/log-acceso.service';
import { MailService } from '../mail/mail.service';
import { Usuario } from '../usuarios/usuario.entity';
import { CaptchaService } from './captcha.service';
import { LoginDto, RegistroDto, RestablecerPasswordDto, VerificarCodigoDto } from './dto/auth.dto';
import { PasswordReset } from './entities/password-reset.entity';
import { evaluarPassword } from './password';

const MAX_INTENTOS = 3;
const MAX_INTENTOS_CODIGO = 3;
const MINUTOS_EXPIRACION_CODIGO = 10;
const CODIGO_BLOQUEADO = 423; // HTTP 423 Locked

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario) private usuarios: Repository<Usuario>,
    @InjectRepository(PasswordReset) private resets: Repository<PasswordReset>,
    private jwt: JwtService,
    private captcha: CaptchaService,
    private accesos: LogAccesoService,
    private config: ConfigService,
    private mail: MailService,
  ) {}

  /** Punto 9: registro con contraseña evaluada y guardada encriptada (bcrypt) */
  async registrar(dto: RegistroDto) {
    const { nivel, faltantes } = evaluarPassword(dto.password);
    if (nivel === 'débil') throw new BadRequestException(`Contraseña débil. Le falta: ${faltantes.join(', ')}`);

    const email = dto.email.toLowerCase();
    if (await this.usuarios.findOneBy({ email })) throw new ConflictException('Ese correo ya está registrado');

    const password = await bcrypt.hash(dto.password, 10);
    const u = await this.usuarios.save(this.usuarios.create({ nombre: dto.nombre, email, password, rol: 'Farmacéutico' }));
    return { id: u.id, email: u.email, rol: u.rol, fortaleza: nivel };
  }

  /** Puntos 10, 11 y 13: CAPTCHA + máximo 3 intentos + log de acceso */
  async login(dto: LoginDto, ip: string, navegador: string) {
    const captchaOk = await this.captcha.validar(dto.captchaId, dto.captchaTexto);
    if (!captchaOk) {
      throw new BadRequestException('CAPTCHA incorrecto o no completado. Intente de nuevo.');
    }

    const email = dto.email.toLowerCase();
    // password tiene select:false, por eso se pide explícitamente aquí
    const usuario = await this.usuarios.createQueryBuilder('u').addSelect('u.password').where('u.email = :email', { email }).getOne();

    if (!usuario) {
      await this.accesos.registrar(email, 'fallido', ip, navegador);
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    if (!usuario.activo) throw new ForbiddenException('Usuario desactivado. Consulte al administrador');

    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
      const minutos = Math.ceil((usuario.bloqueadoHasta.getTime() - Date.now()) / 60_000);
      throw new HttpException(`Cuenta bloqueada. Intente nuevamente en ${minutos} min`, CODIGO_BLOQUEADO);
    }

    if (!(await bcrypt.compare(dto.password, usuario.password))) {
      return this.registrarFallo(usuario, ip, navegador);
    }

    await this.usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: null });
    await this.accesos.registrar(email, 'ingreso', ip, navegador);

    const token = await this.jwt.signAsync({ sub: usuario.id, email, nombre: usuario.nombre, rol: usuario.rol });
    return { token, usuario: { id: usuario.id, nombre: usuario.nombre, email, rol: usuario.rol } };
  }

  async salir(email: string, ip: string, navegador: string) {
    await this.accesos.registrar(email, 'salida', ip, navegador);
    return { ok: true };
  }

  /** Punto 12 (paso 1): genera un código de 6 dígitos (10 min) y lo envía por correo real */
  async olvidePassword(email: string) {
    const usuario = await this.usuarios.findOneBy({ email: email.toLowerCase() });
    if (usuario) {
      await this.resets.update({ idUsuario: usuario.id, usado: false }, { usado: true });
      const codigo = randomInt(0, 1_000_000).toString().padStart(6, '0');
      await this.resets.save(this.resets.create({
        idUsuario: usuario.id,
        codigoHash: await bcrypt.hash(codigo, 10),
        expiraEn: new Date(Date.now() + MINUTOS_EXPIRACION_CODIGO * 60_000),
      }));
      // Envía el código por correo real. Si falla el envío, MailService deja el código en consola (fallback)
      // y no se revela el error al cliente (anti-enumeración).
      await this.mail.enviarCodigoRecuperacion(usuario.email, usuario.nombre, codigo);
    }
    // Misma respuesta exista o no el correo, para no revelar qué correos están registrados
    return { mensaje: 'Si el correo está registrado, recibirá un código para restablecer su contraseña' };
  }

  async verificarCodigo(dto: VerificarCodigoDto) {
    await this.validarCodigo(dto.email, dto.codigo);
    return { mensaje: 'Código verificado correctamente' };
  }

  /** Punto 12 (paso 2): cambia la contraseña usando el código del correo */
  async restablecerPassword(dto: RestablecerPasswordDto) {
    const { usuario, reset } = await this.validarCodigo(dto.email, dto.codigo);

    const { nivel, faltantes } = evaluarPassword(dto.password);
    if (nivel === 'débil') throw new BadRequestException(`Contraseña débil. Le falta: ${faltantes.join(', ')}`);

    await this.usuarios.update(usuario.id, {
      password: await bcrypt.hash(dto.password, 10),
      intentosFallidos: 0, bloqueadoHasta: null,
    });
    reset.usado = true;
    await this.resets.save(reset);
    return { mensaje: 'Contraseña actualizada. Ya puede iniciar sesión' };
  }

  private async validarCodigo(email: string, codigo: string) {
    const usuario = await this.usuarios.findOneBy({ email: email.toLowerCase() });
    if (!usuario) throw new BadRequestException('Código inválido o expirado');

    const reset = await this.resets.findOne({ where: { idUsuario: usuario.id, usado: false }, order: { creadoEn: 'DESC' } });
    if (!reset || reset.expiraEn < new Date()) throw new BadRequestException('Código inválido o expirado');
    if (reset.intentos >= MAX_INTENTOS_CODIGO) throw new BadRequestException('Demasiados intentos. Solicite un nuevo código');

    const ok = await bcrypt.compare(codigo, reset.codigoHash);
    if (!ok) {
      reset.intentos += 1;
      await this.resets.save(reset);
      throw new BadRequestException('Código inválido o expirado');
    }
    return { usuario, reset };
  }

  /** Suma un intento fallido; al llegar a 3 bloquea la cuenta por BLOQUEO_MINUTOS */
  private async registrarFallo(usuario: Usuario, ip: string, navegador: string): Promise<never> {
    const intentos = usuario.intentosFallidos + 1;
    await this.accesos.registrar(usuario.email, 'fallido', ip, navegador);

    if (intentos >= MAX_INTENTOS) {
      const minutos = +(this.config.get('BLOQUEO_MINUTOS') ?? 5);
      await this.usuarios.update(usuario.id, { intentosFallidos: 0, bloqueadoHasta: new Date(Date.now() + minutos * 60_000) });
      throw new HttpException(`Demasiados intentos. Cuenta bloqueada por ${minutos} min`, CODIGO_BLOQUEADO);
    }
    await this.usuarios.update(usuario.id, { intentosFallidos: intentos });
    throw new UnauthorizedException(`Correo o contraseña incorrectos. Intentos restantes: ${MAX_INTENTOS - intentos}`);
  }
}
