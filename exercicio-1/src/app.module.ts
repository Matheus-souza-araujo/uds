import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CobrancaModule } from './cobranca/cobranca.module';
import { RabbitConfigModule } from './rabbitmq/rabbitmq.module';
import { ProvidersModule } from './providers/providers.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ProvidersModule,
    RabbitConfigModule,
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST ?? 'localhost',
      port: parseInt(process.env.DATABASE_PORT ?? '5435', 10),
      username: process.env.DATABASE_USER ?? 'postgres',
      password: process.env.DATABASE_PASSWORD ?? 'postgres',
      database: process.env.DATABASE_NAME ?? 'cobranca_db',
      autoLoadEntities: true,
      synchronize: true, // Em produção, usar migrations
    }),
    ScheduleModule.forRoot(),
    CobrancaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
