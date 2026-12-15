import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { name } from 'nodemailer/lib/package-info.js';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter | null = null;
  private readonly log = new Logger(MailService.name);
    private readonly APIURL = "https://api.brevo.com/v3/smpt/email";


  constructor(private readonly config: ConfigService) {
  }


  async enviarCodigoRecuperacion(email: string, nombre: string, codigo: string) {
    
    const response = await fetch(this.APIURL,{
      method: "POST",
      headers:{
        "api-key": this.config.getOrThrow<string>("BREVO_API_KEY"),
        "Content-type":"application/json",
        accept:"application/json"
      },
      body: JSON.stringify({
        sender:{
          name:this.config.get<string>("BREVO_FROM_NAME") ?? "FarmaGest",
          email:this.config.get<string>("BREVO_FROM_EMAIL")
        },
        to: [{ email:email,name:nombre}],
        subject:"Codigo para reestablecer contraceña ",
        htmlContent: `<p>Hola <b>${nombre}</b>,</p>
      <p>Tu código para restablecer tu contraseña en FarmaGest es:</p>
      <h1 style="letter-spacing: 6px;">${codigo}</h1>
      <p>Este código vence en 10 minutos. Si no lo solicitaste, ignora este correo.</p>`
      })
    })
  }
}
