import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Categoria } from './categoria.entity';
import { CrearCategoriaDto } from './categoria.dto';

@Injectable()
export class CategoriasService extends CrudService<Categoria> {
  constructor(@InjectRepository(Categoria) repo: Repository<Categoria>) { super(repo); }

  async crearCategoria(dto: CrearCategoriaDto) {
    if (await this.repo.findOneBy({ nombre: dto.nombre })) throw new ConflictException('Esa categoría ya existe');
    return this.crear(dto);
  }
}
