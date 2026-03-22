import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateFaturaDto {
  @IsString()
  @IsNotEmpty({ message: 'O número da fatura é obrigatório' })
  @Matches(/^[a-zA-Z0-9\-]+$/, {
    message: 'O número deve conter apenas letras, números e hífens',
  })
  numero: string;

  @IsString()
  @IsNotEmpty({ message: 'O nome do devedor é obrigatório' })
  devedor_nome: string;

  @IsEmail({}, { message: 'E-mail do devedor inválido' })
  @IsNotEmpty({ message: 'O e-mail do devedor é obrigatório' })
  devedor_email: string;

  @IsNumber()
  @Min(0.01, { message: 'O valor deve ser maior que zero' })
  valor: number;

  @IsString()
  @IsNotEmpty({ message: 'A data de vencimento é obrigatória' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Data de vencimento deve estar no formato YYYY-MM-DD',
  })
  data_vencimento: string;

  @IsString()
  @IsOptional()
  descricao?: string;
}
