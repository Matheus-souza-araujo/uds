import { Global, Module } from '@nestjs/common';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { LEMBRETES_EXCHANGE } from '../cobranca/constants/lembretes-queue.constants';

@Global()
@Module({
  imports: [
    RabbitMQModule.forRoot({
      uri: process.env.RABBITMQ_URI ?? 'amqp://rabbit:rabbit@localhost:5672',
      exchanges: [
        {
          name: LEMBRETES_EXCHANGE,
          type: 'direct',
          options: { durable: true },
        },
      ],
      defaultPublishOptions: { persistent: true },
      connectionInitOptions: { wait: false },
    }),
  ],
  exports: [RabbitMQModule],
})
export class RabbitConfigModule {}
