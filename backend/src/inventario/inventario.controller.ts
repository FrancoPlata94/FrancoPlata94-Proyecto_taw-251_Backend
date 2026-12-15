import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CrearLoteDto } from './inventario.dto';
import { InventarioService } from './inventario.service';

@ApiTags('Inventario') @ApiBearerAuth()
@Controller('inventario')
export class InventarioController {
  constructor(private service: InventarioService) {}

  /** Sin filtro lista todos los lotes; con ?productoId=3 solo los de ese producto */
  @Get('lotes') lotes(@Query('productoId') productoId?: string) { return this.service.listarLotes(productoId ? +productoId : undefined); }
  @Post('lotes') entrada(@Body() dto: CrearLoteDto) { return this.service.registrarEntrada(dto); }
  @Get('movimientos') movimientos() { return this.service.listarMovimientos(); }
  @Get('alertas') alertas() { return this.service.alertas(); }
}
