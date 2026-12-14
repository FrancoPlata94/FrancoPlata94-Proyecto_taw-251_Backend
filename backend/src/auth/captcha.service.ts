import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as svgCaptcha from 'svg-captcha';

/** Punto 10: CAPTCHA propio (imagen SVG con texto distorsionado) */
@Injectable()
export class CaptchaService {
  private pendientes = new Map<string, { texto: string; expira: number }>();

  generar() {
    this.limpiarVencidos();
    const { data, text } = svgCaptcha.create({ size: 5, noise: 3, color: true, ignoreChars: '0oO1lI', background: '#f6f7f3' });
    const id = randomUUID();
    this.pendientes.set(id, { texto: text.toLowerCase(), expira: Date.now() + 5 * 60_000 });
    return { id, svg: data };
  }

  /** Un CAPTCHA sirve una sola vez: se borra aunque la respuesta sea incorrecta */
  validar(id: string, texto: string) {
    const captcha = this.pendientes.get(id);
    this.pendientes.delete(id);
    return !!captcha && captcha.expira > Date.now() && captcha.texto === texto.trim().toLowerCase();
  }

  private limpiarVencidos() {
    for (const [id, c] of this.pendientes) if (c.expira < Date.now()) this.pendientes.delete(id);
  }
}
