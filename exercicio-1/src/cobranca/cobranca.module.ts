import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FaturasController } from './faturas.controller';
import { FaturasService } from './faturas.service';
import { LembretesSchedulerService } from './lembretes-scheduler.service';
import { LembretesQueueService } from './lembretes-queue.service';
import { FaturaRepository } from './repositories/fatura.repository';
import { LembreteRepository } from './repositories/lembrete.repository';
import { Fatura } from './entities/fatura.entity';
import { LembreteAgendado } from './entities/lembrete-agendado.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Fatura, LembreteAgendado])],
  controllers: [FaturasController],
  providers: [
    FaturasService,
    LembretesSchedulerService,
    LembretesQueueService,
    FaturaRepository,
    LembreteRepository,
  ],
})
export class CobrancaModule {}
