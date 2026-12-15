import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  private readonly apiUrl = 'https://api.brevo.com/v3/smtp/email';

  constructor(private readonly config: ConfigService) {}

  async enviarCodigoRecuperacion(email: string, nombre: string, codigo: string) {
    const apiKey = this.config.get<string>('BREVO_API_KEY');
    const fromEmail = this.config.get<string>('BREVO_FROM_EMAIL') ?? this.config.get<string>('MAIL_USER');
    const fromName = this.config.get<string>('BREVO_FROM_NAME') ?? 'FarmaGest';

    if (!apiKey || !fromEmail) {
      // Modo desarrollo / sin configurar: mostrar el código en consola
      this.log.warn(`[CORREO SIMULADO] Para: ${email} | Código: ${codigo} (configura BREVO_API_KEY y BREVO_FROM_EMAIL)`);
      return;
    }

    const html = `
      <p>Hola <b>${nombre}</b>,</p>
      <p>Tu código para restablecer tu contraseña en FarmaGest es:</p>
      <h1 style="letter-spacing: 6px;">${codigo}</h1>
      <p>Este código vence en 10 minutos. Si no lo solicitaste, ignora este correo.</p>
    `;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email, name: nombre }],
          subject: 'Código para restablecer tu contraseña - FarmaGest',
          htmlContent: html,
        }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`Brevo ${response.status}: ${text}`);
      }
      this.log.log(`Correo de recuperación enviado a ${email}`);
    } catch (e) {
      this.log.error(`No se pudo enviar correo a ${email}: ${(e as Error).message}`);
      this.log.warn(`[FALLBACK] Código de recuperación para ${email}: ${codigo}`);
    }
  }
}
