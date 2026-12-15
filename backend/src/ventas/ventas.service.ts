import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, LessThan, Repository } from 'typeorm';
import { Cliente } from '../clientes/cliente.entity';
import { InventarioService } from '../inventario/inventario.service';
import { Producto } from '../productos/producto.entity';
import { CrearVentaDto, ReservaPublicaDto } from './venta.dto';
import { DetalleVenta, Venta } from './venta.entity';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private ventas: Repository<Venta>,
    @InjectRepository(DetalleVenta) private detalles: Repository<DetalleVenta>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    @InjectRepository(Cliente) private clientes: Repository<Cliente>,
    private inventario: InventarioService,
    private dataSource: DataSource,
  ) {}

  async listar() {
    await this.expirarReservas();
    return this.ventas.find({ relations: { cliente: true, detalles: { producto: true } }, order: { fecha: 'DESC' } });
  }

  /** Catálogo público: solo productos activos con stock disponible */
  async catalogoPublico() {
    const [productos, stock] = await Promise.all([
      this.productos.find({ where: { activo: true }, relations: { categoria: true }, order: { nombre: 'ASC' } }),
      this.inventario.stockPorProducto(),
    ]);
    return productos.map(p => ({
      id: p.id,
      nombre: p.nombre,
      categoria: p.categoria.nombre,
      precio: p.precio,
      stock: stock.get(p.id) ?? 0,
    }));
  }

  /** Reserva pública (cliente sin cuenta). No descuenta stock hasta que el personal la entregue. */
  async crearReservaPublica(dto: ReservaPublicaDto) {
    const producto = await this.productos.findOneBy({ id: dto.productoId, activo: true });
    if (!producto) throw new BadRequestException('El producto no existe o no está disponible');
    if (dto.cantidad > 10) throw new BadRequestException('Máximo 10 unidades por reserva');

    const stock = (await this.inventario.stockPorProducto()).get(producto.id) ?? 0;
    if (dto.cantidad > stock) throw new BadRequestException('No hay stock suficiente para reservar esa cantidad');

    const detalle = this.detalles.create({ productoId: producto.id, cantidad: dto.cantidad, precioUnitario: producto.precio });
    const venta = this.ventas.create({
      estado: 'Reservada',
      total: detalle.cantidad * detalle.precioUnitario,
      usuarioId: null,
      clienteId: null,
      clienteNombre: dto.nombre.trim(),
      clienteTelefono: dto.telefono.trim(),
      reservaExpira: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 horas
      detalles: [detalle],
    });
    const guardada = await this.ventas.save(venta);
    return {
      id: guardada.id,
      producto: producto.nombre,
      cantidad: dto.cantidad,
      total: guardada.total,
      expira: guardada.reservaExpira,
      mensaje: 'Reserva registrada. Pasa por la farmacia a recoger y pagar antes de que expire.',
    };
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
    const cliente = dto.clienteId ? await this.clientes.findOneBy({ id: dto.clienteId }) : null;
    const venta = this.ventas.create({
      estado: dto.reserva ? 'Reservada' : 'Pagada',
      total,
      usuarioId,
      clienteId: dto.clienteId ?? null,
      clienteNombre: cliente?.nombre ?? null,
      reservaExpira: dto.reserva ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null, // reservas internas: 24h
      detalles,
    });

    if (dto.reserva) return this.ventas.save(venta); // la reserva no toca el stock

    // Venta normal: descontar stock y guardar todo en una sola transacción
    return this.dataSource.transaction(async manager => {
      for (const d of detalles) await this.inventario.descontarFEFO(manager, d.productoId, d.cantidad, 'Venta');
      return manager.save(venta);
    });
  }

  /** Convierte una reserva en venta pagada y recién ahí descuenta el stock */
  async entregar(id: number) {
    await this.expirarReservas();
    const venta = await this.buscarReserva(id);
    return this.dataSource.transaction(async manager => {
      for (const d of venta.detalles) await this.inventario.descontarFEFO(manager, d.productoId, d.cantidad, `Reserva ${id}`);
      venta.estado = 'Pagada';
      venta.reservaExpira = null;
      return manager.save(venta);
    });
  }

  async anular(id: number) {
    const venta = await this.buscarReserva(id);
    venta.estado = 'Anulada';
    venta.reservaExpira = null;
    return this.ventas.save(venta);
  }

  /** Marca como anuladas las reservas vencidas (no tocan stock porque nunca lo descontaron) */
  private async expirarReservas() {
    await this.ventas.update(
      { estado: 'Reservada', reservaExpira: LessThan(new Date()) },
      { estado: 'Anulada', reservaExpira: null },
    );
  }

  private async buscarReserva(id: number) {
    const venta = await this.ventas.findOne({ where: { id }, relations: { detalles: true } });
    if (!venta) throw new NotFoundException('Venta no encontrada');
    if (venta.estado !== 'Reservada') throw new BadRequestException('Solo se pueden entregar o anular reservas');
    if (venta.reservaExpira && venta.reservaExpira < new Date()) {
      venta.estado = 'Anulada';
      await this.ventas.save(venta);
      throw new BadRequestException('La reserva expiró y fue anulada');
    }
    return venta;
  }
}
