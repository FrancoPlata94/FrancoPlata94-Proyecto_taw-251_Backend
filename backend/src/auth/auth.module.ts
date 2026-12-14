import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogAccesoModule } from '../log-acceso/log-acceso.module';
import { Usuario } from '../usuarios/usuario.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario]), LogAccesoModule],
  controllers: [AuthController],
  providers: [AuthService, CaptchaService],
})
export class AuthModule {}
