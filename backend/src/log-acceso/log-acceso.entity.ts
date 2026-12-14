import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type EventoAcceso = 'ingreso' | 'salida' | 'fallido';

/** Punto 13: quién entró o salió, desde qué IP y navegador, y cuándo */
@Entity()
export class LogAcceso {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 100 }) usuario: string;
  @Column({ type: 'varchar', length: 10 }) evento: EventoAcceso;
  @Column({ length: 50 }) ip: string;
  @Column({ length: 255 }) navegador: string;
  @CreateDateColumn() fecha: Date;
}
