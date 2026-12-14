import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Producto } from '../productos/producto.entity';
import { InventarioController } from './inventario.controller';
import { InventarioService } from './inventario.service';
import { Lote } from './lote.entity';
import { Movimiento } from './movimiento.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Lote, Movimiento, Producto])],
  controllers: [InventarioController],
  providers: [InventarioService],
  exports: [InventarioService],
})
export class InventarioModule {}
