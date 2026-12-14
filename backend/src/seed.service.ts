import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Categoria } from './categorias/categoria.entity';
import { Cliente } from './clientes/cliente.entity';
import { enDias } from './common/utilidades';
import { Lote } from './inventario/lote.entity';
import { Producto } from './productos/producto.entity';
import { Proveedor } from './proveedores/proveedor.entity';
import { Usuario } from './usuarios/usuario.entity';

/** Al arrancar con la base vacía, crea usuarios y datos de ejemplo para poder probar de inmediato */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger('Seed');

  constructor(
    @InjectRepository(Usuario) private usuarios: Repository<Usuario>,
    @InjectRepository(Categoria) private categorias: Repository<Categoria>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    @InjectRepository(Lote) private lotes: Repository<Lote>,
    @InjectRepository(Proveedor) private proveedores: Repository<Proveedor>,
    @InjectRepository(Cliente) private clientes: Repository<Cliente>,
    private config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    if ((await this.usuarios.count()) > 0) return;

    const clave = this.config.get<string>('SEED_PASSWORD') ?? 'Farmacia#2026';
    const password = await bcrypt.hash(clave, 10);
    await this.usuarios.save([
      { nombre: 'Dueño', email: 'dueno@farmacia.bo', password, rol: 'Dueño' as const },
      { nombre: 'Regente', email: 'regente@farmacia.bo', password, rol: 'Regente' as const },
      { nombre: 'Farmacéutico', email: 'farma@farmacia.bo', password, rol: 'Farmacéutico' as const },
    ].map(u => this.usuarios.create(u)));

    const cats = await this.categorias.save(['Analgésicos', 'Antibióticos', 'Vitaminas', 'Cuidado personal', 'Primeros auxilios'].map(nombre => ({ nombre })));
    const provs = await this.proveedores.save([
      { nombre: 'Droguería Boliviana', telefono: '22411100', suministra: 'Analgésicos, vitaminas' },
      { nombre: 'Distribuidora Andina', telefono: '22455500', suministra: 'Antibióticos' },
    ]);
    await this.clientes.save([{ nombre: 'María Quispe', telefono: '71234567', ci: '5123456 LP' }, { nombre: 'Carlos Mamani', telefono: '76543210', ci: '4098765 LP' }]);

    // [nombre, índice de categoría, precio, stock mínimo, cantidad del lote, días hasta vencer]
    const datos: [string, number, number, number, number, number][] = [
      ['Paracetamol 500 mg', 0, 1.5, 20, 80, 240], ['Ibuprofeno 400 mg', 0, 2.2, 15, 18, 60],
      ['Amoxicilina 500 mg', 1, 4.5, 12, 12, 20], ['Vitamina C 1 g', 2, 3, 10, 9, 12],
      ['Alcohol 70° 250 ml', 4, 12, 5, 30, 90], ['Protector solar FPS 50', 3, 68, 3, 14, 28],
    ];
    for (const [i, [nombre, c, precio, stockMinimo, cantidad, dias]] of datos.entries()) {
      const p = await this.productos.save(this.productos.create({ nombre, precio, stockMinimo, categoriaId: cats[c].id }));
      await this.lotes.save(this.lotes.create({ codigo: `L-${2300 + i}`, cantidad, vence: enDias(dias), productoId: p.id, proveedorId: provs[i % 2].id }));
    }
    this.log.log(`Datos de ejemplo creados. Usuarios: dueno@ / regente@ / farma@farmacia.bo — contraseña: ${clave}`);
  }
}
