import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Categoria {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true, length: 60 }) nombre: string;
  @Column({ default: true }) activo: boolean;
}
