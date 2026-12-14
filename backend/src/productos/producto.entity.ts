import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Categoria } from '../categorias/categoria.entity';
import { decimal } from '../common/utilidades';

@Entity()
export class Producto {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 100 }) nombre: string;
  @Column('decimal', { precision: 10, scale: 2, transformer: decimal }) precio: number;
  @Column({ default: 10 }) stockMinimo: number;
  @Column({ default: true }) activo: boolean;

  @Column() categoriaId: number;
  @ManyToOne(() => Categoria, { nullable: false }) @JoinColumn({ name: 'categoriaId' }) categoria: Categoria;
}
