import { PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CrearProveedorDto {
  @IsString() @MinLength(3) @MaxLength(80) nombre: string;
  @IsOptional() @Matches(/^[0-9+\- ]{7,15}$/, { message: 'Teléfono inválido (solo números, 7 a 15 dígitos)' }) telefono?: string;
  @IsOptional() @IsString() @MaxLength(200) suministra?: string;
}
export class ActualizarProveedorDto extends PartialType(CrearProveedorDto) {}
