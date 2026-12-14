import { PartialType } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CrearCategoriaDto {
  @IsString() @MinLength(3) @MaxLength(60) nombre: string;
}
export class ActualizarCategoriaDto extends PartialType(CrearCategoriaDto) {}
