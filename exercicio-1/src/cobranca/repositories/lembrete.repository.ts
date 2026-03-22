import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import {
  LembreteAgendado,
  StatusLembrete,
} from '../entities/lembrete-agendado.entity';
import { Fatura } from '../entities/fatura.entity';
import { EntityManager } from 'typeorm';

export interface CreateLembreteData {
  fatura_id: string;
  tipo: LembreteAgendado['tipo'];
  data_agendada: Date;
  status?: StatusLembrete;
  tentativa?: number;
}

export interface UpdateLembreteStatusData {
  status: StatusLembrete;
  data_envio?: Date;
  erro_mensagem?: string;
  tentativa?: number;
}

@Injectable()
export class LembreteRepository {
  constructor(
    @InjectRepository(LembreteAgendado)
    private readonly repository: Repository<LembreteAgendado>,
  ) {}

  async saveMany(lembretes: CreateLembreteData[]): Promise<LembreteAgendado[]> {
    const entities = this.repository.create(lembretes);
    return this.repository.save(entities);
  }

  async findPendentesComDataPassada(
    dataLimite: Date,
  ): Promise<LembreteAgendado[]> {
    return this.repository.find({
      where: {
        status: StatusLembrete.PENDENTE,
        data_agendada: LessThanOrEqual(dataLimite),
      },
      order: { data_agendada: 'ASC' },
    });
  }

  async runInTransaction<T>(
    fn: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = this.repository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await fn(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findParaProcessarComLock(
    manager: EntityManager,
    lembreteId: string,
  ): Promise<LembreteAgendado | null> {
    return manager.findOne(LembreteAgendado, {
      where: { id: lembreteId, status: StatusLembrete.PENDENTE },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async findFaturaById(
    manager: EntityManager,
    faturaId: string,
  ): Promise<Fatura | null> {
    return manager.findOne(Fatura, {
      where: { id: faturaId },
    });
  }

  async update(
    manager: EntityManager,
    lembreteId: string,
    data: UpdateLembreteStatusData,
  ): Promise<void> {
    await manager.update(LembreteAgendado, { id: lembreteId }, data);
  }
}
