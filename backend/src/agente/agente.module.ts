import { Module } from '@nestjs/common';
import { InventarioModule } from '../inventario/inventario.module';
import { AgenteController } from './agente.controller';
import { AgenteService } from './agente.service';

@Module({ imports: [InventarioModule], controllers: [AgenteController], providers: [AgenteService] })
export class AgenteModule {}
