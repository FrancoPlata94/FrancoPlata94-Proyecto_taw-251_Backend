import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsOptional, Min, ValidateNested } from 'class-validator';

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
