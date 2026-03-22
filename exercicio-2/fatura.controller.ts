import {
  Controller,
  Get,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { Fatura } from './fatura.entity';
import { FaturaService } from './fatura.service';

@Controller('faturas')
export class FaturaController {
  constructor(private readonly faturaService: FaturaService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async listarFaturas(@Request() req: { user: { id: string } }): Promise<Fatura[]> {
    return this.faturaService.listarPorUsuario(req.user.id);
  }
}
