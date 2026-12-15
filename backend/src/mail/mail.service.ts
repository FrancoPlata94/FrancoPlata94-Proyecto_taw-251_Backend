import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter | null = null;
  private readonly log = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('MAIL_HOST');
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASS');
    if (host && user && pass) {
      const rejectUnauthorized = this.config.get<string>('MAIL_TLS_REJECT_UNAUTHORIZED');
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.config.get('MAIL_PORT') ?? 587),
        secure: Number(this.config.get('MAIL_PORT')) === 465,
        auth: { user, pass },
        // Por defecto false para evitar "self-signed certificate in certificate chain" en redes/antivirus Windows.
        // En producción puedes poner MAIL_TLS_REJECT_UNAUTHORIZED=true.
        tls: { rejectUnauthorized: rejectUnauthorized === 'true' },
      });
    } else {
      this.log.warn('Correo no configurado (MAIL_HOST/MAIL_USER/MAIL_PASS). Se usará modo consola (se mostrará el código en logs).');
    }
  }

  async enviarCodigoRecuperacion(email: string, nombre: string, codigo: string) {
    const from = this.config.get<string>('MAIL_FROM') ?? this.config.get<string>('MAIL_USER') ?? 'no-reply@farmagest.local';
    const html = `
      <p>Hola <b>${nombre}</b>,</p>
      <p>Tu código para restablecer tu contraseña en FarmaGest es:</p>
      <h1 style="letter-spacing: 6px;">${codigo}</h1>
      <p>Este código vence en 10 minutos. Si no lo solicitaste, ignora este correo.</p>
    `;

    if (!this.transporter) {
      // Modo desarrollo: mostrar el código en consola si no hay SMTP configurado
      this.log.warn(`[CORREO SIMULADO] Para: ${email} | Código: ${codigo}`);
      return;
    }
    try {
      await this.transporter.sendMail({ from, to: email, subject: 'Código para restablecer tu contraseña - FarmaGest', html });
      this.log.log(`Correo de recuperación enviado a ${email}`);
    } catch (e) {
      // No romper el flujo: el código ya está guardado; se deja en consola para poder continuar.
      this.log.error(`No se pudo enviar correo a ${email}: ${(e as Error).message}`);
      this.log.warn(`[FALLBACK] Código de recuperación para ${email}: ${codigo}`);
    }
  }
}
