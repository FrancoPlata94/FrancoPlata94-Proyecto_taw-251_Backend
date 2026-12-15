import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Rol } from '../common/roles';

@Entity()
export class Usuario {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 60 }) nombre: string;
  @Column({ unique: true, length: 100 }) email: string;

  /** Hash bcrypt. select:false => nunca sale en las consultas normales */
  @Column({ select: false }) password: string;

  @Column({ type: 'varchar', length: 20, default: 'Farmacéutico' }) rol: Rol;
  @Column({ default: true }) activo: boolean;

  // Control de intentos de login (punto 11)
  @Column({ default: 0 }) intentosFallidos: number;
  @Column({ type: 'timestamp', nullable: true }) bloqueadoHasta: Date | null;

  // Recuperación de contraseña (punto 12): se guarda solo el hash del token
  @Column({ type: 'varchar', nullable: true, select: false }) resetToken: string | null;
  @Column({ type: 'timestamp', nullable: true, select: false }) resetExpira: Date | null;

  @CreateDateColumn() creadoEn: Date;
}
