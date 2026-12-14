import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Producto } from '../productos/producto.entity';

@Entity()
export class Movimiento {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 10 }) tipo: 'Entrada' | 'Salida';
  @Column() cantidad: number;
  @Column({ length: 50 }) referencia: string;
  @CreateDateColumn() fecha: Date;

  @Column() productoId: number;
  @ManyToOne(() => Producto) @JoinColumn({ name: 'productoId' }) producto: Producto;
}
