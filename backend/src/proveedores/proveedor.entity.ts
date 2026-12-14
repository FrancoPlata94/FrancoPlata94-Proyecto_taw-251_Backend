import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Proveedor {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 80 }) nombre: string;
  @Column({ type: 'varchar', length: 15, nullable: true }) telefono: string | null;
  @Column({ type: 'varchar', length: 200, nullable: true }) suministra: string | null;
  @Column({ default: true }) activo: boolean;
}
