import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class PasswordReset {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  idUsuario: number;

  @Column()
  codigoHash: string;

  @Column({ type: 'timestamp' })
  expiraEn: Date;

  @Column({ default: false })
  usado: boolean;

  @Column({ default: 0 })
  intentos: number;

  @CreateDateColumn()
  creadoEn: Date;
}
