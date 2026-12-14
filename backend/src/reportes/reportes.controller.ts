import { Controller, Get, Res } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Repository } from 'typeorm';
import { Roles } from '../common/roles';
import { enviarPdf } from '../common/pdf';
import { InventarioService } from '../inventario/inventario.service';
import { Venta } from '../ventas/venta.entity';
import { ProductosService } from '../productos/productos.service';

/** Punto 7: reportes en PDF */
@ApiTags('Reportes PDF') @ApiBearerAuth() @ApiProduces('application/pdf') @Roles('Dueño', 'Regente')
@Controller('reportes')
export class ReportesController {
  constructor(
    @InjectRepository(Venta) private ventas: Repository<Venta>,
    private productos: ProductosService,
    private inventario: InventarioService,
  ) {}

  @Get('ventas')
  async ventasPdf(@Res() res: Response) {
    const ventas = await this.ventas.find({ where: { estado: 'Pagada' }, relations: { cliente: true }, order: { fecha: 'DESC' } });
    enviarPdf(res, 'ventas.pdf', {
      titulo: 'Reporte de ventas', columnas: ['N.º', 'Fecha', 'Cliente', 'Total (Bs)'],
      filas: ventas.map(v => [v.id, v.fecha.toLocaleDateString('es-BO'), v.cliente?.nombre ?? '—', v.total.toFixed(2)]),
    });
  }

  @Get('inventario')
  async inventarioPdf(@Res() res: Response) {
    const productos = await this.productos.listarConStock();
    enviarPdf(res, 'inventario.pdf', {
      titulo: 'Reporte de inventario', columnas: ['Producto', 'Categoría', 'Stock', 'Mínimo'],
      filas: productos.map(p => [p.nombre, p.categoria.nombre, p.stock, p.stockMinimo]),
    });
  }

  @Get('por-vencer')
  async porVencerPdf(@Res() res: Response) {
    const { porVencer } = await this.inventario.alertas();
    enviarPdf(res, 'por-vencer.pdf', {
      titulo: 'Productos próximos a vencer', columnas: ['Producto', 'Lote', 'Cantidad', 'Vence'],
      filas: porVencer.map(l => [l.producto, l.codigo, l.cantidad, l.vencido ? `${l.vence} (vencido)` : l.vence]),
    });
  }

  @Get('bajo-stock')
  async bajoStockPdf(@Res() res: Response) {
    const { stockBajo } = await this.inventario.alertas();
    enviarPdf(res, 'bajo-stock.pdf', {
      titulo: 'Productos con bajo stock', columnas: ['Producto', 'Stock', 'Mínimo'],
      filas: stockBajo.map(p => [p.nombre, p.stock, p.stockMinimo]),
    });
  }
}
