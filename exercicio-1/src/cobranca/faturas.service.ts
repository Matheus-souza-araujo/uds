import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { addDays, subDays } from 'date-fns';
import { CreateFaturaDto } from './dto/create-fatura.dto';
import { Fatura } from './entities/fatura.entity';
import {
  StatusLembrete,
  TipoLembrete,
} from './entities/lembrete-agendado.entity';
import { FaturaRepository } from './repositories/fatura.repository';
import { LembreteRepository } from './repositories/lembrete.repository';

@Injectable()
export class FaturasService {
  constructor(
    private readonly faturaRepository: FaturaRepository,
    private readonly lembreteRepository: LembreteRepository,
  ) {}

  async create(createFaturaDto: CreateFaturaDto): Promise<Fatura> {
    const numeroExistente = await this.faturaRepository.findByNumero(
      createFaturaDto.numero,
    );

    if (numeroExistente) {
      throw new ConflictException(
        `Já existe uma fatura com o número ${createFaturaDto.numero}`,
      );
    }

    const dataVencimento = new Date(
      `${createFaturaDto.data_vencimento}T12:00:00.000Z`,
    );
    if (isNaN(dataVencimento.getTime())) {
      throw new ConflictException('Data de vencimento inválida');
    }

    const fatura = await this.faturaRepository.create({
      numero: createFaturaDto.numero,
      devedor_nome: createFaturaDto.devedor_nome,
      devedor_email: createFaturaDto.devedor_email,
      valor: createFaturaDto.valor,
      data_vencimento: dataVencimento,
      descricao: createFaturaDto.descricao ?? null,
    });

    const lembretes = this.criarLembretesAgendados(fatura);
    await this.lembreteRepository.saveMany(lembretes);

    const faturaComLembretes = await this.faturaRepository.findById(fatura.id);
    return faturaComLembretes!;
  }

  private criarLembretesAgendados(fatura: Fatura): Array<{
    fatura_id: string;
    tipo: TipoLembrete;
    data_agendada: Date;
    status: StatusLembrete;
    tentativa: number;
  }> {
    const vencimento = new Date(fatura.data_vencimento);
    const dataVencimento = new Date(
      Date.UTC(
        vencimento.getFullYear(),
        vencimento.getMonth(),
        vencimento.getDate(),
        9,
        0,
        0,
        0,
      ),
    ); // Envio às 9h UTC para consistência

    return [
      {
        fatura_id: fatura.id,
        tipo: TipoLembrete.D_MENOS_3,
        data_agendada: subDays(dataVencimento, 3),
        status: StatusLembrete.PENDENTE,
        tentativa: 0,
      },
      {
        fatura_id: fatura.id,
        tipo: TipoLembrete.D_MAIS_1,
        data_agendada: addDays(dataVencimento, 1),
        status: StatusLembrete.PENDENTE,
        tentativa: 0,
      },
      {
        fatura_id: fatura.id,
        tipo: TipoLembrete.D_MAIS_7,
        data_agendada: addDays(dataVencimento, 7),
        status: StatusLembrete.PENDENTE,
        tentativa: 0,
      },
    ];
  }

  async findOne(id: string): Promise<Fatura> {
    const fatura = await this.faturaRepository.findById(id);
    if (!fatura) {
      throw new NotFoundException(`Fatura ${id} não encontrada`);
    }
    return fatura;
  }
}
