import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, LessThanOrEqual, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { diasHasta, enDias, fechaISO } from '../common/utilidades';
import { Producto } from '../productos/producto.entity';
import { CrearLoteDto } from './inventario.dto';
import { Lote } from './lote.entity';
import { Movimiento } from './movimiento.entity';

@Injectable()
export class InventarioService {
  constructor(
    @InjectRepository(Lote) private lotes: Repository<Lote>,
    @InjectRepository(Movimiento) private movimientos: Repository<Movimiento>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
  ) {}

  listarLotes(productoId?: number) {
    return this.lotes.find({ where: productoId ? { productoId } : {}, relations: { producto: true, proveedor: true }, order: { vence: 'ASC' } });
  }

  listarMovimientos(limite = 50) {
    return this.movimientos.find({ relations: { producto: true }, order: { fecha: 'DESC' }, take: limite });
  }

  /** Registra la entrada de un lote y deja constancia en los movimientos */
  async registrarEntrada(dto: CrearLoteDto) {
    if (!(await this.productos.findOneBy({ id: dto.productoId }))) throw new NotFoundException('El producto no existe');
    if (dto.vence < fechaISO()) throw new BadRequestException('No se puede ingresar un lote ya vencido');

    const lote = await this.lotes.save(this.lotes.create({ ...dto, proveedorId: dto.proveedorId ?? null }));
    await this.movimientos.save(this.movimientos.create({ tipo: 'Entrada', cantidad: dto.cantidad, referencia: dto.codigo, productoId: dto.productoId }));
    return lote;
  }

  /** Stock por producto = suma de los lotes que NO están vencidos */
  async stockPorProducto() {
    const filas = await this.lotes.createQueryBuilder('l')
      .select('l.productoId', 'productoId').addSelect('SUM(l.cantidad)', 'stock')
      .where('l.vence >= :hoy', { hoy: fechaISO() })
      .groupBy('l.productoId').getRawMany<{ productoId: number; stock: string }>();
    return new Map(filas.map(f => [Number(f.productoId), Number(f.stock)]));
  }

  /** Alertas del punto "Alertas de stock y vencimiento" */
  async alertas() {
    const stock = await this.stockPorProducto();
    const activos = await this.productos.findBy({ activo: true });
    const stockBajo = activos
      .map(p => ({ id: p.id, nombre: p.nombre, stock: stock.get(p.id) ?? 0, stockMinimo: p.stockMinimo }))
      .filter(p => p.stock <= p.stockMinimo);

    const lotes = await this.lotes.find({
      where: { cantidad: MoreThan(0), vence: LessThanOrEqual(enDias(30)) },
      relations: { producto: true }, order: { vence: 'ASC' },
    });
    const porVencer = lotes.map(l => ({
      loteId: l.id, producto: l.producto.nombre, codigo: l.codigo, cantidad: l.cantidad,
      vence: l.vence, dias: diasHasta(l.vence), vencido: diasHasta(l.vence) < 0,
    }));
    return { stockBajo, porVencer };
  }

  /**
   * Descuenta stock usando FEFO (First Expired, First Out): sale primero el lote
   * que vence antes. Se ejecuta dentro de una transacción para no dejar datos a medias.
   */
  async descontarFEFO(manager: EntityManager, productoId: number, cantidad: number, referencia: string) {
    const lotes = await manager.find(Lote, {
      where: { productoId, cantidad: MoreThan(0), vence: MoreThanOrEqual(fechaISO()) },
      order: { vence: 'ASC' },
    });

    let falta = cantidad;
    for (const lote of lotes) {
      const tomar = Math.min(lote.cantidad, falta);
      lote.cantidad -= tomar;
      falta -= tomar;
      await manager.save(lote);
      if (falta === 0) break;
    }
    if (falta > 0) {
      const p = await manager.findOneByOrFail(Producto, { id: productoId });
      throw new BadRequestException(`Stock insuficiente de ${p.nombre}`);
    }
    await manager.save(manager.create(Movimiento, { tipo: 'Salida', cantidad, referencia, productoId }));
  }
}
