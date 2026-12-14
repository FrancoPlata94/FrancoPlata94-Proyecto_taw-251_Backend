import { Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Rol, ROLES, Roles } from '../common/roles';
import { Payload, UsuarioActual } from '../common/usuario-actual';
import { Usuario } from './usuario.entity';

export class CambiarRolDto {
  @IsIn(ROLES) rol: Rol;
}

@ApiTags('Usuarios') @ApiBearerAuth() @Roles('Dueño')
@Controller('usuarios')
export class UsuariosController {
  constructor(@InjectRepository(Usuario) private repo: Repository<Usuario>) {}

  @Get() listar() { return this.repo.find({ order: { id: 'ASC' } }); }

  @Patch(':id/rol')
  async cambiarRol(@Param('id', ParseIntPipe) id: number, @Body() dto: CambiarRolDto) {
    await this.repo.update(id, { rol: dto.rol });
    return this.repo.findOneBy({ id });
  }

  /** Eliminación lógica de usuarios */
  @Delete(':id')
  async desactivar(@Param('id', ParseIntPipe) id: number, @UsuarioActual() yo: Payload) {
    if (id === yo.sub) throw new ForbiddenException('No puede desactivar su propia cuenta');
    await this.repo.update(id, { activo: false });
    return { ok: true };
  }

  @Patch(':id/activar')
  async activar(@Param('id', ParseIntPipe) id: number) {
    await this.repo.update(id, { activo: true, intentosFallidos: 0, bloqueadoHasta: null });
    return { ok: true };
  }
}
