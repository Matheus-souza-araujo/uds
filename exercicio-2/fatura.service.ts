import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Fatura } from './fatura.entity';

@Injectable()
export class FaturaService {
  constructor(
    @InjectRepository(Fatura)
    private readonly faturaRepo: Repository<Fatura>,
  ) {}

  async listarPorUsuario(userId: string): Promise<Fatura[]> {
    if (!userId) {
      throw new UnauthorizedException('Usuário não autenticado');
    }
    return this.faturaRepo.find({
      where: { userId },
      order: { created_at: 'DESC' },
    });
  }
}
