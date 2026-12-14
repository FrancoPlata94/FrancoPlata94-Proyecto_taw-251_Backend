import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Rol } from './roles';

/** Datos del usuario que vienen dentro del token JWT */
export interface Payload { sub: number; email: string; nombre: string; rol: Rol }

/** Uso: metodo(@UsuarioActual() usuario: Payload) */
export const UsuarioActual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Payload => ctx.switchToHttp().getRequest().user,
);
