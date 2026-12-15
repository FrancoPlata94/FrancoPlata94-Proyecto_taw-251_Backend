import { Request } from 'express';

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha en formato YYYY-MM-DD */
export function fechaISO(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** Fecha de hoy + n días (n puede ser negativo) */
export function enDias(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return fechaISO(d);
}
/** Cuántos días faltan para una fecha (negativo si ya pasó) */
export function diasHasta(fecha: string) {
  const dia = (f: string) => new Date(f + 'T00:00:00').getTime();
  return Math.round((dia(fecha) - dia(fechaISO())) / 86_400_000);
}

/** PostgreSQL devuelve DECIMAL como texto; este transformer lo convierte a número */
export const decimal = { to: (v: number) => v, from: (v: string | null) => (v === null ? null : parseFloat(v)) };

/** IP y navegador de quien hace la petición (para el log de acceso) */
export function datosCliente(req: Request) {
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || req.ip || 'desconocida';
  return { ip, navegador: (req.headers['user-agent'] ?? 'desconocido').slice(0, 255) };
}
