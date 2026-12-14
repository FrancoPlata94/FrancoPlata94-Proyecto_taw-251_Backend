import {
  BadRequestException, ConflictException, ForbiddenException, HttpException,
  Injectable, Logger, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { MoreThan, Repository } from 'typeorm';
import { LogAccesoService } from '../log-acceso/log-acceso.service';
import { Usuario } from '../usuarios/usuario.entity';
import { CaptchaService } from './captcha.service';
import { LoginDto, RegistroDto, RestablecerPasswordDto } from './dto/auth.dto';
import { evaluarPassword } from './password';

const MAX_INTENTOS = 3;
const CODIGO_BLOQUEADO = 423; // HTTP 423 Locked
const sha256 = (texto: string) => createHash('sha256').update(texto).digest('hex');

@Injectable()
export class AuthService {
  private readonly log = new Logger(AuthService.name);

  constructor(
    @InjectRepository(Usuario) private usuarios: Repository<Usuario>,
    private jwt: JwtService,
    private captcha: CaptchaService,
    private accesos: LogAccesoService,
    private config: ConfigService,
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
    if (!this.captcha.validar(dto.captchaId, dto.captchaTexto)) {
      throw new BadRequestException('CAPTCHA incorrecto o vencido. Pida uno nuevo.');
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

  /** Punto 12 (paso 1): genera un enlace de un solo uso que vence en 30 minutos */
  async olvidePassword(email: string) {
    const usuario = await this.usuarios.findOneBy({ email: email.toLowerCase() });
    if (usuario) {
      const token = randomBytes(32).toString('hex');
      await this.usuarios.update(usuario.id, { resetToken: sha256(token), resetExpira: new Date(Date.now() + 30 * 60_000) });
      const frontend = (this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173').split(',')[0];
      // En producción aquí se envía el correo (Nodemailer + SMTP). En desarrollo se muestra en consola.
      this.log.warn(`[CORREO SIMULADO] Enlace para ${usuario.email}: ${frontend}/restablecer?token=${token}`);
    }
    // Misma respuesta exista o no el correo, para no revelar qué correos están registrados
    return { mensaje: 'Si el correo está registrado, recibirá un enlace para restablecer su contraseña' };
  }

  /** Punto 12 (paso 2): cambia la contraseña usando el token del enlace */
  async restablecerPassword(dto: RestablecerPasswordDto) {
    const usuario = await this.usuarios.findOneBy({ resetToken: sha256(dto.token), resetExpira: MoreThan(new Date()) });
    if (!usuario) throw new BadRequestException('El enlace no es válido o ya venció');

    const { nivel, faltantes } = evaluarPassword(dto.password);
    if (nivel === 'débil') throw new BadRequestException(`Contraseña débil. Le falta: ${faltantes.join(', ')}`);

    await this.usuarios.update(usuario.id, {
      password: await bcrypt.hash(dto.password, 10),
      resetToken: null, resetExpira: null, intentosFallidos: 0, bloqueadoHasta: null,
    });
    return { mensaje: 'Contraseña actualizada. Ya puede iniciar sesión' };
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
