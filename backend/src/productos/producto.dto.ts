import { PartialType } from '@nestjs/swagger';
import { IsInt, IsNumber, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CrearProductoDto {
  @IsString() @MinLength(2) @MaxLength(100) nombre: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(100000) precio: number;
  @IsInt() @Min(0) stockMinimo: number;
  @IsInt() categoriaId: number;
}
export class ActualizarProductoDto extends PartialType(CrearProductoDto) {}
