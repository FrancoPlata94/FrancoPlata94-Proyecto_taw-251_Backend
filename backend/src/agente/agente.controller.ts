import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Roles } from '../common/roles';
import { AgenteService } from './agente.service';

export class ConsultaDto {
  @IsString() @MinLength(3) @MaxLength(300) pregunta: string;
}

@ApiTags('Agente inteligente') @ApiBearerAuth() @Roles('Dueño', 'Regente')
@Controller('agente')
export class AgenteController {
  constructor(private service: AgenteService) {}

  @Post('consultar') consultar(@Body() dto: ConsultaDto) { return this.service.consultar(dto.pregunta); }
}
