import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventoAcceso, LogAcceso } from './log-acceso.entity';

@Injectable()
export class LogAccesoService {
  constructor(@InjectRepository(LogAcceso) private repo: Repository<LogAcceso>) {}

  registrar(usuario: string, evento: EventoAcceso, ip: string, navegador: string) {
    return this.repo.save(this.repo.create({ usuario, evento, ip, navegador }));
  }

  listar(limite = 100) {
    return this.repo.find({ order: { fecha: 'DESC' }, take: limite });
  }
}
