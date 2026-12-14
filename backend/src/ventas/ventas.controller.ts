import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Payload, UsuarioActual } from '../common/usuario-actual';
import { CrearVentaDto } from './venta.dto';
import { VentasService } from './ventas.service';

@ApiTags('Ventas y reservas') @ApiBearerAuth()
@Controller('ventas')
export class VentasController {
  constructor(private service: VentasService) {}

  @Get() listar() { return this.service.listar(); }
  @Post() crear(@Body() dto: CrearVentaDto, @UsuarioActual() usuario: Payload) { return this.service.crear(dto, usuario.sub); }
  @Patch(':id/entregar') entregar(@Param('id', ParseIntPipe) id: number) { return this.service.entregar(id); }
  @Patch(':id/anular') anular(@Param('id', ParseIntPipe) id: number) { return this.service.anular(id); }
}
