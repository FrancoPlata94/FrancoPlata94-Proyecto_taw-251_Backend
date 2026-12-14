import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarioModule } from '../inventario/inventario.module';
import { Producto } from '../productos/producto.entity';
import { DetalleVenta, Venta } from './venta.entity';
import { VentasController } from './ventas.controller';
import { VentasService } from './ventas.service';

@Module({
  imports: [TypeOrmModule.forFeature([Venta, DetalleVenta, Producto]), InventarioModule],
  controllers: [VentasController],
  providers: [VentasService],
})
export class VentasModule {}
