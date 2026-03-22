import { Module, Global } from '@nestjs/common';
import { EmailProviderAbstract } from './email/email-provider.abstract';
import { EmailProviderService } from './email/email-provider.service';

@Global()
@Module({
  providers: [
    {
      provide: EmailProviderAbstract,
      useClass: EmailProviderService,
    },
  ],
  exports: [EmailProviderAbstract],
})
export class ProvidersModule {}
