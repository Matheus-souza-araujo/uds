import { Injectable, Logger } from '@nestjs/common';
import {
  EmailProviderAbstract,
  SendEmailOptions,
} from './email-provider.abstract';

@Injectable()
export class EmailProviderService extends EmailProviderAbstract {
  private readonly logger = new Logger(EmailProviderService.name);

  async send(options: SendEmailOptions): Promise<boolean> {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    try {
      this.logger.debug(
        `[SIMULAÇÃO] Enviando e-mail para ${options.to} - Assunto: ${options.subject}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }
}
