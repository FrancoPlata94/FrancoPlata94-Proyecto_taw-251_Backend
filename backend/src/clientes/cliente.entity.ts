import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Cliente {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 80 }) nombre: string;
  @Column({ type: 'varchar', length: 15, nullable: true }) telefono: string | null;
  @Column({ type: 'varchar', length: 20, nullable: true }) ci: string | null;
  @Column({ default: true }) activo: boolean;
}
