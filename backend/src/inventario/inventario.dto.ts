import { IsDateString, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CrearLoteDto {
  @IsInt() productoId: number;
  @IsString() @MinLength(2) @MaxLength(30) codigo: string;
  @IsInt() @Min(1) @Max(100000) cantidad: number;
  @IsDateString() vence: string; // YYYY-MM-DD
  @IsOptional() @IsInt() proveedorId?: number;
}
