import { SetMetadata } from '@nestjs/common';

export const ROLES = ['Dueño', 'Regente', 'Farmacéutico'] as const;
export type Rol = (typeof ROLES)[number];

/** Limita un endpoint a ciertos roles. Ej: @Roles('Dueño', 'Regente') */
export const Roles = (...roles: Rol[]) => SetMetadata('roles', roles);

/** Marca un endpoint como abierto (no pide token). Ej: login, captcha */
export const Publico = () => SetMetadata('publico', true);
