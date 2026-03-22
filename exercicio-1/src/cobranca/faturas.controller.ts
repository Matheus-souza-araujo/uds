import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CreateFaturaDto } from './dto/create-fatura.dto';
import { Fatura } from './entities/fatura.entity';
import { FaturasService } from './faturas.service';

@Controller('faturas')
export class FaturasController {
  constructor(private readonly faturasService: FaturasService) {}

  @Post()
  async create(@Body() createFaturaDto: CreateFaturaDto): Promise<Fatura> {
    return this.faturasService.create(createFaturaDto);
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Fatura> {
    return this.faturasService.findOne(id);
  }
}
