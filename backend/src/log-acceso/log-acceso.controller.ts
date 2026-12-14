import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/roles';
import { LogAccesoService } from './log-acceso.service';

@ApiTags('Log de acceso') @ApiBearerAuth() @Roles('Dueño', 'Regente')
@Controller('log-acceso')
export class LogAccesoController {
  constructor(private service: LogAccesoService) {}

  @Get() listar(@Query('limite') limite?: string) { return this.service.listar(limite ? +limite : 100); }
}
