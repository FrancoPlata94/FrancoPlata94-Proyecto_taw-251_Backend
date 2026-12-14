import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles';
import { ActualizarClienteDto, CrearClienteDto } from './cliente.dto';
import { ClientesService } from './clientes.service';

@ApiTags('Clientes') @ApiBearerAuth()
@Controller('clientes')
export class ClientesController {
  constructor(private service: ClientesService) {}

  @Get() listar() { return this.service.listar(); }
  @Post() crear(@Body() dto: CrearClienteDto) { return this.service.crear(dto); }
  @Patch(':id') actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarClienteDto) { return this.service.actualizar(id, dto); }

  @Roles('Dueño', 'Regente') @Delete(':id')
  desactivar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, false); }

  @Roles('Dueño', 'Regente') @Patch(':id/activar')
  activar(@Param('id', ParseIntPipe) id: number) { return this.service.cambiarEstado(id, true); }
}
