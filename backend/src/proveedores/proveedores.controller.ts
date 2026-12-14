import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles';
import { ActualizarProveedorDto, CrearProveedorDto } from './proveedor.dto';
import { ProveedoresService } from './proveedores.service';

@ApiTags('Proveedores') @ApiBearerAuth() @Roles('Dueño', 'Regente')
@Controller('proveedores')
export class ProveedoresController {
  constructor(private service: ProveedoresService) {}

  @Get() listar() { return this.service.listar(); }
  @Post() crear(@Body() dto: CrearProveedorDto) { return this.service.crear(dto); }
  @Patch(':id') actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarProveedorDto) { return this.service.actualizar(id, dto); }
  @Delete(':id') desactivar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, false); }
  @Patch(':id/activar') activar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, true); }
}
