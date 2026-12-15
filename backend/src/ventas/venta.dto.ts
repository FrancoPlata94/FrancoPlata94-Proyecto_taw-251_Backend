import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class ItemVentaDto {
  @IsInt() productoId: number;
  @IsInt() @Min(1) cantidad: number;
}

export class CrearVentaDto {
  @IsOptional() @IsInt() clienteId?: number;
  /** true = guarda como reserva (no descuenta stock hasta entregarla) */
  @IsOptional() @IsBoolean() reserva?: boolean;
  @IsArray() @ArrayMinSize(1, { message: 'La venta debe tener al menos un producto' })
  @ValidateNested({ each: true }) @Type(() => ItemVentaDto) items: ItemVentaDto[];
}

export class ReservaPublicaDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) nombre: string;
  @IsOptional() @IsString() @MinLength(6) @MaxLength(30) telefono: string;
  /** Compatibilidad con una sola reserva */
  @IsOptional() @IsInt() productoId: number;
  @IsOptional() @IsInt() @Min(1) @Max(10) cantidad: number;
  /** Carrito: varias reservas en una sola orden */
  @IsOptional() @IsArray() @ArrayMinSize(1, { message: 'El carrito está vacío' })
  @ValidateNested({ each: true }) @Type(() => ItemVentaDto) items: ItemVentaDto[];
}
