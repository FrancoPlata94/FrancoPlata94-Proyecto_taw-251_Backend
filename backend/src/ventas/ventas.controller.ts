import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Publico } from '../common/roles';
import { Payload, UsuarioActual } from '../common/usuario-actual';
import { CrearVentaDto, ReservaPublicaDto } from './venta.dto';
import { VentasService } from './ventas.service';

@ApiTags('Ventas y reservas')
@Controller('ventas')
export class VentasController {
  constructor(private service: VentasService) {}

  /** Catálogo público para clientes (sin login) */
  @Publico() @Get('catalogo')
  catalogo() { return this.service.catalogoPublico(); }

  /** Reserva pública para clientes (sin login). Expira en 2 horas si no se recoge. */
  @Publico() @Post('reservar')
  reservar(@Body() dto: ReservaPublicaDto) { return this.service.crearReservaPublica(dto); }

  @ApiBearerAuth() @Get()
  listar() { return this.service.listar(); }

  @ApiBearerAuth() @Post()
  crear(@Body() dto: CrearVentaDto, @UsuarioActual() usuario: Payload) { return this.service.crear(dto, usuario.sub); }

  @ApiBearerAuth() @Patch(':id/entregar')
  entregar(@Param('id', ParseIntPipe) id: number) { return this.service.entregar(id); }

  @ApiBearerAuth() @Patch(':id/anular')
  anular(@Param('id', ParseIntPipe) id: number) { return this.service.anular(id); }
}
