import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { InventarioService } from '../inventario/inventario.service';
import { Producto } from '../productos/producto.entity';
import { CrearVentaDto } from './venta.dto';
import { DetalleVenta, Venta } from './venta.entity';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private ventas: Repository<Venta>,
    @InjectRepository(DetalleVenta) private detalles: Repository<DetalleVenta>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    private inventario: InventarioService,
    private dataSource: DataSource,
  ) {}

  listar() {
    return this.ventas.find({ relations: { cliente: true, detalles: { producto: true } }, order: { fecha: 'DESC' } });
  }

  async crear(dto: CrearVentaDto, usuarioId: number) {
    const ids = [...new Set(dto.items.map(i => i.productoId))];
    const productos = await this.productos.findBy({ id: In(ids), activo: true });
    if (productos.length !== ids.length) throw new BadRequestException('Algún producto no existe o está inactivo');

    // El precio lo pone el servidor (nunca confiamos en el precio que manda el navegador)
    const detalles = dto.items.map(i =>
      this.detalles.create({ productoId: i.productoId, cantidad: i.cantidad, precioUnitario: productos.find(p => p.id === i.productoId)!.precio }),
    );
    const total = detalles.reduce((suma, d) => suma + d.cantidad * d.precioUnitario, 0);
    const venta = this.ventas.create({ estado: dto.reserva ? 'Reservada' : 'Pagada', total, usuarioId, clienteId: dto.clienteId ?? null, detalles });

    if (dto.reserva) return this.ventas.save(venta); // la reserva no toca el stock

    // Venta normal: descontar stock y guardar todo en una sola transacción
    return this.dataSource.transaction(async manager => {
      for (const d of detalles) await this.inventario.descontarFEFO(manager, d.productoId, d.cantidad, 'Venta');
      return manager.save(venta);
    });
  }

  /** Convierte una reserva en venta pagada y recién ahí descuenta el stock */
  async entregar(id: number) {
    const venta = await this.buscarReserva(id);
    return this.dataSource.transaction(async manager => {
      for (const d of venta.detalles) await this.inventario.descontarFEFO(manager, d.productoId, d.cantidad, `Reserva ${id}`);
      venta.estado = 'Pagada';
      return manager.save(venta);
    });
  }

  async anular(id: number) {
    const venta = await this.buscarReserva(id);
    venta.estado = 'Anulada';
    return this.ventas.save(venta);
  }

  private async buscarReserva(id: number) {
    const venta = await this.ventas.findOne({ where: { id }, relations: { detalles: true } });
    if (!venta) throw new NotFoundException('Venta no encontrada');
    if (venta.estado !== 'Reservada') throw new BadRequestException('Solo se pueden entregar o anular reservas');
    return venta;
  }
}
