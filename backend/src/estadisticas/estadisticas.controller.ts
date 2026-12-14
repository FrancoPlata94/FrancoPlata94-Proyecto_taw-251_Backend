import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles';
import { EstadisticasService } from './estadisticas.service';

@ApiTags('Estadísticas') @ApiBearerAuth() @Roles('Dueño', 'Regente')
@Controller('estadisticas')
export class EstadisticasController {
  constructor(private service: EstadisticasService) {}

  @Get('resumen') resumen() { return this.service.resumen(); }
  @Get('ventas-por-dia') ventasPorDia() { return this.service.ventasPorDia(); }
  @Get('mas-vendidos') masVendidos() { return this.service.masVendidos(); }
}
