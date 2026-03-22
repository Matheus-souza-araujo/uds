import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Fatura } from './fatura.entity';

export enum TipoLembrete {
  D_MENOS_3 = 'D-3',
  D_MAIS_1 = 'D+1',
  D_MAIS_7 = 'D+7',
}

export enum StatusLembrete {
  PENDENTE = 'pendente',
  ENVIADO = 'enviado',
  FALHOU = 'falhou',
}

@Entity('lembrete_agendado')
export class LembreteAgendado {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  fatura_id: string;

  @ManyToOne(() => Fatura, (fatura) => fatura.lembretes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'fatura_id' })
  fatura: Fatura;

  @Column({
    type: 'enum',
    enum: TipoLembrete,
  })
  tipo: TipoLembrete;

  @Column({ type: 'timestamp' })
  data_agendada: Date;

  @Column({
    type: 'enum',
    enum: StatusLembrete,
    default: StatusLembrete.PENDENTE,
  })
  status: StatusLembrete;

  @Column({ type: 'timestamp', nullable: true })
  data_envio: Date | null;

  @Column({ type: 'varchar', nullable: true })
  erro_mensagem: string | null;

  @Column({ default: 0 })
  tentativa: number;

  @CreateDateColumn()
  created_at: Date;
}
