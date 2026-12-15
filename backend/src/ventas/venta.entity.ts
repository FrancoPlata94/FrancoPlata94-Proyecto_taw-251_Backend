import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Cliente } from '../clientes/cliente.entity';
import { decimal } from '../common/utilidades';
import { Producto } from '../productos/producto.entity';

export type EstadoVenta = 'Pagada' | 'Reservada' | 'Anulada';

@Entity()
export class Venta {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 12 }) estado: EstadoVenta;
  @Column('decimal', { precision: 10, scale: 2, transformer: decimal }) total: number;
  @CreateDateColumn() fecha: Date;
  @Column({ type: 'int', nullable: true }) usuarioId: number | null; // quién la registró

  @Column({ type: 'int', nullable: true }) clienteId: number | null;
  @ManyToOne(() => Cliente, { nullable: true }) @JoinColumn({ name: 'clienteId' }) cliente: Cliente | null;

  // Para reservas públicas (cliente sin cuenta)
  @Column({ type: 'varchar', length: 80, nullable: true }) clienteNombre: string | null;
  @Column({ type: 'varchar', length: 30, nullable: true }) clienteTelefono: string | null;
  @Column({ type: 'timestamp', nullable: true }) reservaExpira: Date | null;

  @OneToMany(() => DetalleVenta, d => d.venta, { cascade: true }) detalles: DetalleVenta[];
}

@Entity()
export class DetalleVenta {
  @PrimaryGeneratedColumn() id: number;
  @Column() cantidad: number;
  @Column('decimal', { precision: 10, scale: 2, transformer: decimal }) precioUnitario: number;

  @ManyToOne(() => Venta, v => v.detalles, { onDelete: 'CASCADE' }) venta: Venta;

  @Column() productoId: number;
  @ManyToOne(() => Producto) @JoinColumn({ name: 'productoId' }) producto: Producto;
}
