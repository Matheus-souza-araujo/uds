import { Injectable, Logger } from '@nestjs/common';
import { AmqpConnection, RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import {
  LembreteAgendado,
  StatusLembrete,
} from './entities/lembrete-agendado.entity';
import { Fatura, StatusFatura } from './entities/fatura.entity';
import { EmailProviderAbstract } from '../providers/email/email-provider.abstract';

import {
  LEMBRETES_EXCHANGE,
  LEMBRETES_QUEUE,
  LEMBRETES_ROUTING_KEY,
} from './constants/lembretes-queue.constants';
import { LembreteRepository } from './repositories/lembrete.repository';

export { LEMBRETES_EXCHANGE, LEMBRETES_QUEUE, LEMBRETES_ROUTING_KEY };

export interface ProcessarLembreteMessage {
  lembrete_id: string;
}

/**
 * Serviço de fila RabbitMQ para processamento de lembretes.
 * Publica mensagens na fila e consome para enviar e-mails e atualizar status.
 */
@Injectable()
export class LembretesQueueService {
  private readonly logger = new Logger(LembretesQueueService.name);

  constructor(
    private readonly amqpConnection: AmqpConnection,
    private readonly lembreteRepository: LembreteRepository,
    private readonly emailProvider: EmailProviderAbstract,
  ) {}

  /**
   * Publica um lembrete na fila para processamento assíncrono.
   */
  async publicarLembrete(lembreteId: string): Promise<void> {
    await this.amqpConnection.publish(
      LEMBRETES_EXCHANGE,
      LEMBRETES_ROUTING_KEY,
      { lembrete_id: lembreteId } satisfies ProcessarLembreteMessage,
      { persistent: true },
    );
    this.logger.debug(`Lembrete ${lembreteId} publicado na fila`);
  }

  @RabbitSubscribe({
    exchange: LEMBRETES_EXCHANGE,
    routingKey: LEMBRETES_ROUTING_KEY,
    queue: LEMBRETES_QUEUE,
    queueOptions: { durable: true },
  })
  async processarLembrete(message: ProcessarLembreteMessage): Promise<void> {
    const { lembrete_id } = message;

    if (!lembrete_id) {
      this.logger.warn('Mensagem recebida sem lembrete_id, ignorando');
      return;
    }

    try {
      await this.lembreteRepository.runInTransaction(async (manager) => {
        const lembrete = await this.lembreteRepository.findParaProcessarComLock(
          manager,
          lembrete_id,
        );

        if (!lembrete) {
          this.logger.debug(
            `Lembrete ${lembrete_id} já foi processado ou não existe`,
          );
          return;
        }

        const fatura = await this.lembreteRepository.findFaturaById(
          manager,
          lembrete.fatura_id,
        );

        if (fatura?.status === StatusFatura.PAGA) {
          await this.lembreteRepository.update(manager, lembrete_id, {
            status: StatusLembrete.FALHOU,
            erro_mensagem: 'Fatura já foi paga - lembrete cancelado',
          });
          this.logger.debug(`Lembrete ${lembrete_id} cancelado: fatura paga`);
          return;
        }

        const enviado = await this.enviarEmailLembrete(lembrete, fatura);

        if (enviado) {
          await this.lembreteRepository.update(manager, lembrete_id, {
            status: StatusLembrete.ENVIADO,
            data_envio: new Date(),
          });
          this.logger.log(
            `Lembrete ${lembrete_id} (${lembrete.tipo}) enviado para ${fatura?.devedor_email}`,
          );
        } else {
          await this.lembreteRepository.update(manager, lembrete_id, {
            status: StatusLembrete.FALHOU,
            data_envio: new Date(),
            erro_mensagem: 'Falha no envio (simulado)',
            tentativa: lembrete.tentativa + 1,
          });
          this.logger.warn(`Lembrete ${lembrete_id} falhou no envio`);
        }
      });
    } catch (error) {
      this.logger.error(
        `Erro ao processar lembrete ${lembrete_id}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error; // Propaga para Nack e retry/DLQ
    }
  }

  private async enviarEmailLembrete(
    lembrete: LembreteAgendado,
    fatura: Fatura | null,
  ): Promise<boolean> {
    const email = fatura?.devedor_email ?? 'desconhecido';
    const nome = fatura?.devedor_nome ?? 'Devedor';
    const valor = fatura?.valor ?? 0;
    const numero = fatura?.numero ?? '';

    const subject = this.construirAssunto(lembrete.tipo);
    const body = this.construirCorpo(lembrete.tipo, nome, numero, valor);

    return this.emailProvider.send({
      to: email,
      subject,
      body,
    });
  }

  private construirAssunto(tipo: string): string {
    const mensagens: Record<string, string> = {
      'D-3': 'Lembrete: sua fatura vence em 3 dias',
      'D+1': 'Lembrete: sua fatura venceu ontem',
      'D+7': 'Lembrete: sua fatura venceu há 7 dias',
    };
    return mensagens[tipo] ?? `Lembrete de cobrança - ${tipo}`;
  }

  private construirCorpo(
    tipo: string,
    nome: string,
    numero: string,
    valor: number,
  ): string {
    return [
      `Olá ${nome},`,
      '',
      `Este é um lembrete automático da régua de cobranças (${tipo}).`,
      '',
      `Fatura: ${numero}`,
      `Valor: R$ ${Number(valor).toFixed(2)}`,
      '',
      'Por favor, regularize sua situação para evitar cobranças adicionais.',
    ].join('\n');
  }
}
