import { NotFoundException } from '@nestjs/common';
import { DeepPartial, FindOptionsWhere, Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/**
 * CRUD básico reutilizable. Cada módulo (categorías, clientes, proveedores, productos)
 * lo extiende. Nunca se borra un registro: se desactiva (eliminación lógica, punto 3).
 */
export class CrudService<T extends { id: number; activo: boolean }> {
  constructor(protected readonly repo: Repository<T>) {}

  listar() {
    return this.repo.find({ order: { id: 'DESC' } as any });
  }

  async obtener(id: number) {
    const fila = await this.repo.findOneBy({ id } as FindOptionsWhere<T>);
    if (!fila) throw new NotFoundException('Registro no encontrado');
    return fila;
  }

  crear(datos: DeepPartial<T>) {
    return this.repo.save(this.repo.create(datos));
  }

  async actualizar(id: number, datos: QueryDeepPartialEntity<T>) {
    await this.obtener(id); // lanza 404 si no existe
    await this.repo.update(id, datos);
    return this.obtener(id);
  }

  /** Eliminación lógica: activo = false. Para restaurar: activo = true. */
  cambiarEstado(id: number, activo: boolean) {
    return this.actualizar(id, { activo } as unknown as QueryDeepPartialEntity<T>);
  }
}
