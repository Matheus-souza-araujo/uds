import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LembretesQueueService } from './lembretes-queue.service';
import { LembreteRepository } from './repositories/lembrete.repository';

@Injectable()
export class LembretesSchedulerService {
  private readonly logger = new Logger(LembretesSchedulerService.name);

  constructor(
    private readonly lembreteRepository: LembreteRepository,
    private readonly lembretesQueue: LembretesQueueService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async enfileirarLembretesPendentes(): Promise<void> {
    const agora = new Date();

    const lembretes =
      await this.lembreteRepository.findPendentesComDataPassada(agora);

    if (lembretes.length === 0) {
      return;
    }

    this.logger.log(
      `Enfileirando ${lembretes.length} lembrete(s) pendente(s) na fila`,
    );

    for (const lembrete of lembretes) {
      try {
        await this.lembretesQueue.publicarLembrete(lembrete.id);
      } catch (error) {
        this.logger.error(
          `Falha ao publicar lembrete ${lembrete.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
}
