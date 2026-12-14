import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { enDias, fechaISO } from '../common/utilidades';
import { InventarioService } from '../inventario/inventario.service';
import { DetalleVenta, Venta } from '../ventas/venta.entity';

/** Datos para los gráficos del dashboard (punto 8) */
@Injectable()
export class EstadisticasService {
  constructor(
    @InjectRepository(Venta) private ventas: Repository<Venta>,
    @InjectRepository(DetalleVenta) private detalles: Repository<DetalleVenta>,
    private inventario: InventarioService,
  ) {}

  async resumen() {
    const alertas = await this.inventario.alertas();
    return {
      ventasHoy: await this.totalDesde(fechaISO()),
      ventasSemana: await this.totalDesde(enDias(-6)),
      bajoStock: alertas.stockBajo.length,
      porVencer: alertas.porVencer.length,
    };
  }

  /** Total vendido por cada uno de los últimos 7 días (incluye días sin ventas) */
  async ventasPorDia() {
    const filas = await this.ventas.createQueryBuilder('v')
      .select("DATE_FORMAT(v.fecha, '%Y-%m-%d')", 'dia').addSelect('SUM(v.total)', 'total')
      .where("v.estado = 'Pagada'").andWhere('DATE(v.fecha) >= :desde', { desde: enDias(-6) })
      .groupBy('dia').getRawMany<{ dia: string; total: string }>();
    const porDia = new Map(filas.map(f => [f.dia, Number(f.total)]));
    return Array.from({ length: 7 }, (_, i) => { const dia = enDias(i - 6); return { dia, total: porDia.get(dia) ?? 0 }; });
  }

  /** Los 5 productos con más unidades vendidas */
  async masVendidos() {
    const filas = await this.detalles.createQueryBuilder('d')
      .innerJoin('d.venta', 'v').innerJoin('d.producto', 'p')
      .select('p.nombre', 'nombre').addSelect('SUM(d.cantidad)', 'cantidad')
      .where("v.estado = 'Pagada'").groupBy('p.id').addGroupBy('p.nombre')
      .orderBy('cantidad', 'DESC').limit(5).getRawMany<{ nombre: string; cantidad: string }>();
    return filas.map(f => ({ nombre: f.nombre, cantidad: Number(f.cantidad) }));
  }

  private async totalDesde(desde: string) {
    const r = await this.ventas.createQueryBuilder('v')
      .select('COALESCE(SUM(v.total), 0)', 'total')
      .where("v.estado = 'Pagada'").andWhere('DATE(v.fecha) >= :desde', { desde }).getRawOne<{ total: string }>();
    return Number(r?.total ?? 0);
  }
}
