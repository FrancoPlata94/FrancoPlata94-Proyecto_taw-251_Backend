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

  /** Reserva pública (cliente sin cuenta). Acepta un producto o un carrito completo. No descuenta stock hasta entregar. */
  async crearReservaPublica(dto: ReservaPublicaDto) {
    const nombre = dto.nombre?.trim();
    const telefono = dto.telefono?.trim();
    if (!nombre || nombre.length < 2) throw new BadRequestException('Ingresa tu nombre');
    if (!telefono || telefono.length < 6) throw new BadRequestException('Ingresa un teléfono de contacto');

    const solicitados = dto.items?.length
      ? dto.items
      : dto.productoId ? [{ productoId: dto.productoId, cantidad: dto.cantidad ?? 1 }] : [];
    if (!solicitados.length) throw new BadRequestException('Agrega al menos un producto al carrito');

    // Unimos productos repetidos y validamos cantidades antes de tocar la base de datos
    const cantidades = new Map<number, number>();
    for (const item of solicitados) {
      if (!Number.isInteger(item.productoId) || !Number.isInteger(item.cantidad) || item.cantidad < 1 || item.cantidad > 10)
        throw new BadRequestException('Cada producto debe tener entre 1 y 10 unidades');
      cantidades.set(item.productoId, (cantidades.get(item.productoId) ?? 0) + item.cantidad);
    }
    const pedido = [...cantidades.entries()];
    if (pedido.some(([, cantidad]) => cantidad > 10)) throw new BadRequestException('Máximo 10 unidades por producto');

    const ids = pedido.map(([id]) => id);
    const productos = await this.productos.findBy({ id: In(ids), activo: true });
    if (productos.length !== ids.length) throw new BadRequestException('Algún producto ya no está disponible');

    const stock = await this.inventario.stockPorProducto();
    const detalles = pedido.map(([productoId, cantidad]) => {
      const producto = productos.find(p => p.id === productoId)!;
      if (cantidad > (stock.get(productoId) ?? 0)) throw new BadRequestException(`No hay stock suficiente de ${producto.nombre}`);
      return this.detalles.create({ productoId, cantidad, precioUnitario: producto.precio });
    });

    const expira = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 horas
    const venta = this.ventas.create({
      estado: 'Reservada',
      total: detalles.reduce((suma, d) => suma + d.cantidad * d.precioUnitario, 0),
      usuarioId: null,
      clienteId: null,
      clienteNombre: nombre,
      clienteTelefono: telefono,
      reservaExpira: expira,
      detalles,
    });
    const guardada = await this.ventas.save(venta);
    return {
      id: guardada.id,
      producto: productos[0].nombre, // compatibilidad con el formato anterior
      cantidad: detalles[0].cantidad,
      items: detalles.map(d => ({ productoId: d.productoId, nombre: productos.find(p => p.id === d.productoId)!.nombre, cantidad: d.cantidad })),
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
