import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles';
import { ActualizarProductoDto, CrearProductoDto } from './producto.dto';
import { ProductosService } from './productos.service';

@ApiTags('Productos') @ApiBearerAuth()
@Controller('productos')
export class ProductosController {
  constructor(private service: ProductosService) {}

  @Get() listar() { return this.service.listarConStock(); }
  @Post() crear(@Body() dto: CrearProductoDto) { return this.service.crear(dto); }
  @Patch(':id') actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarProductoDto) { return this.service.actualizar(id, dto); }

  /** Eliminación lógica: el producto queda inactivo pero su historial se conserva */
  @Roles('Dueño', 'Regente') @Delete(':id')
  desactivar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, false); }

  @Roles('Dueño', 'Regente') @Patch(':id/activar')
  activar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, true); }
}
