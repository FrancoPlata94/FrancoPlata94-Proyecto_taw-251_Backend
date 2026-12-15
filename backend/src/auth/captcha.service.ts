import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * CAPTCHA con Cloudflare Turnstile (punto 10).
 * - Si TURNSTILE_SECRET_KEY está configurado: valida el token con Cloudflare.
 * - Si NO está configurado: modo desarrollo (acepta) para no bloquear pruebas locales.
 */
@Injectable()
export class CaptchaService {
  constructor(private config: ConfigService) {}

  obtenerConfig() {
    return {
      provider: 'turnstile',
      siteKey: this.config.get<string>('TURNSTILE_SITE_KEY') ?? '',
    };
  }

  async validar(_id: string, token: string): Promise<boolean> {
    const secret = this.config.get<string>('TURNSTILE_SECRET_KEY');
    // Modo desarrollo: sin claves configuradas no se bloquea la prueba local
    if (!secret) return true;

    if (!token) return false;
    try {
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: token }),
      });
      const data = (await r.json()) as { success?: boolean };
      return data.success === true;
    } catch {
      return false;
    }
  }
}
