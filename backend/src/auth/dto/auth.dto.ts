import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegistroDto {
  @IsString() @MinLength(3) @MaxLength(60) nombre: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(64) password: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
  @IsString() captchaId: string;
  @IsString() captchaTexto: string;
}

export class FortalezaDto {
  @IsString() password: string;
}

export class OlvidePasswordDto {
  @IsEmail() email: string;
}

export class RestablecerPasswordDto {
  @IsString() token: string;
  @IsString() @MinLength(8) @MaxLength(64) password: string;
}
