import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogAccesoModule } from '../log-acceso/log-acceso.module';
import { MailModule } from '../mail/mail.module';
import { Usuario } from '../usuarios/usuario.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { PasswordReset } from './entities/password-reset.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, PasswordReset]), LogAccesoModule, MailModule],
  controllers: [AuthController],
  providers: [AuthService, CaptchaService],
})
export class AuthModule {}
