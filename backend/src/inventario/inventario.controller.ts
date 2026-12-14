import { Body, Controller, Get, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CrearLoteDto } from './inventario.dto';
import { InventarioService } from './inventario.service';

@ApiTags('Inventario') @ApiBearerAuth()
@Controller('inventario')
export class InventarioController {
  constructor(private service: InventarioService) {}

  @Get('lotes') lotes(@Query('productoId', new ParseIntPipe({ optional: true })) productoId?: number) { return this.service.listarLotes(productoId); }
  @Post('lotes') entrada(@Body() dto: CrearLoteDto) { return this.service.registrarEntrada(dto); }
  @Get('movimientos') movimientos() { return this.service.listarMovimientos(); }
  @Get('alertas') alertas() { return this.service.alertas(); }
}
