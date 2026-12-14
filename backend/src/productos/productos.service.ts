import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { InventarioService } from '../inventario/inventario.service';
import { Producto } from './producto.entity';

@Injectable()
export class ProductosService extends CrudService<Producto> {
  constructor(@InjectRepository(Producto) repo: Repository<Producto>, private inventario: InventarioService) { super(repo); }

  /** Lista productos con su categoría y el stock actual (suma de lotes vigentes) */
  async listarConStock() {
    const [productos, stock] = await Promise.all([
      this.repo.find({ relations: { categoria: true }, order: { nombre: 'ASC' } }),
      this.inventario.stockPorProducto(),
    ]);
    return productos.map(p => ({ ...p, stock: stock.get(p.id) ?? 0 }));
  }
}
