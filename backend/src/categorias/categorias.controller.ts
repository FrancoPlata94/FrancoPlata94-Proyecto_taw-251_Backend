import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles';
import { ActualizarCategoriaDto, CrearCategoriaDto } from './categoria.dto';
import { CategoriasService } from './categorias.service';

@ApiTags('Categorías') @ApiBearerAuth()
@Controller('categorias')
export class CategoriasController {
  constructor(private service: CategoriasService) {}

  @Get() listar() { return this.service.listar(); }
  @Post() crear(@Body() dto: CrearCategoriaDto) { return this.service.crearCategoria(dto); }
  @Patch(':id') actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarCategoriaDto) { return this.service.actualizar(id, dto); }

  @Roles('Dueño', 'Regente') @Delete(':id')
  desactivar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, false); }

  @Roles('Dueño', 'Regente') @Patch(':id/activar')
  activar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, true); }
}
