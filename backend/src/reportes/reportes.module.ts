import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarioModule } from '../inventario/inventario.module';
import { Producto } from '../productos/producto.entity';
import { ProductosService } from '../productos/productos.service';
import { Venta } from '../ventas/venta.entity';
import { ReportesController } from './reportes.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Venta, Producto]), InventarioModule],
  controllers: [ReportesController],
  providers: [ProductosService],
})
export class ReportesModule {}
