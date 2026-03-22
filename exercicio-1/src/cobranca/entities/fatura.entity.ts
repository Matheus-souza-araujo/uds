import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { LembreteAgendado } from './lembrete-agendado.entity';

export enum StatusFatura {
  PENDENTE = 'pendente',
  PAGA = 'paga',
  VENCIDA = 'vencida',
}

@Entity('fatura')
export class Fatura {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  numero: string;

  @Column()
  devedor_nome: string;

  @Column()
  devedor_email: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  valor: number;

  @Column({ type: 'date' })
  data_vencimento: Date;

  @Column({
    type: 'enum',
    enum: StatusFatura,
    default: StatusFatura.PENDENTE,
  })
  status: StatusFatura;

  @Column({ type: 'varchar', nullable: true })
  descricao: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => LembreteAgendado, (lembrete) => lembrete.fatura)
  lembretes: LembreteAgendado[];
}
