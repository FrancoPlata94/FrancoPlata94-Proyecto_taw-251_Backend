import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Producto } from '../productos/producto.entity';
import { Proveedor } from '../proveedores/proveedor.entity';

/** Un lote = una entrada de producto con su propia fecha de vencimiento */
@Entity()
export class Lote {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 30 }) codigo: string;
  @Column() cantidad: number;
  @Column({ type: 'date' }) vence: string; // YYYY-MM-DD
  @CreateDateColumn() creadoEn: Date;

  @Column() productoId: number;
  @ManyToOne(() => Producto) @JoinColumn({ name: 'productoId' }) producto: Producto;

  @Column({ type: 'int', nullable: true }) proveedorId: number | null;
  @ManyToOne(() => Proveedor, { nullable: true }) @JoinColumn({ name: 'proveedorId' }) proveedor: Proveedor | null;
}
