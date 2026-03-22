import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Fatura, StatusFatura } from '../entities/fatura.entity';

export interface CreateFaturaData {
  numero: string;
  devedor_nome: string;
  devedor_email: string;
  valor: number;
  data_vencimento: Date;
  descricao?: string | null;
}

@Injectable()
export class FaturaRepository {
  constructor(
    @InjectRepository(Fatura)
    private readonly repository: Repository<Fatura>,
  ) {}

  async findByNumero(numero: string): Promise<Fatura | null> {
    return this.repository.findOne({
      where: { numero },
    });
  }

  async findById(id: string): Promise<Fatura | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['lembretes'],
    });
  }

  async create(data: CreateFaturaData): Promise<Fatura> {
    const fatura = this.repository.create({
      ...data,
      status: StatusFatura.PENDENTE,
    });
    return this.repository.save(fatura);
  }
}
