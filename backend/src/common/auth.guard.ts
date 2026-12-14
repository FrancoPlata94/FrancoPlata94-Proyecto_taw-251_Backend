import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Rol } from './roles';

/**
 * Guard global: se aplica a TODAS las rutas.
 * 1. Si la ruta es @Publico() deja pasar.
 * 2. Si no, exige un token JWT válido.
 * 3. Si la ruta tiene @Roles(...), verifica que el rol del usuario esté permitido.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const destinos = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('publico', destinos)) return true;

    const req = ctx.switchToHttp().getRequest();
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) throw new UnauthorizedException('Debe iniciar sesión');

    try {
      req.user = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Sesión inválida o vencida');
    }

    const roles = this.reflector.getAllAndOverride<Rol[]>('roles', destinos);
    if (roles && !roles.includes(req.user.rol)) throw new ForbiddenException('No tiene permiso para esta acción');
    return true;
  }
}
