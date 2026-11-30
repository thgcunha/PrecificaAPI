import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Param,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  ApiBodyZod,
  nomeSchema,
  percentualSchema,
  tipoCanalSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
import {
  Balcao,
  CanalDeVenda,
  Ifood,
  Maquininha,
  WhatsApp,
} from '../../domain/canais';
import { decimal } from '../../domain/decimal';
import {
  RecursoNaoEncontradoError,
  ValorInvalidoError,
} from '../../domain/erros';
import { somarPercentuais } from '../../domain/percentuais';
import type { CanalVenda, TipoCanalVenda } from '../../generated/prisma/client';
import { Sessao, SomenteAdmin } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';

const canalSchema = z.strictObject({
  nome: nomeSchema,
  percentualMaquininha: percentualSchema.default('0'),
  percentualCanal: percentualSchema.default('0'),
});

export function validarTaxasDoCanal(
  tipo: TipoCanalVenda,
  entrada: Pick<
    z.infer<typeof canalSchema>,
    'percentualMaquininha' | 'percentualCanal'
  >,
): void {
  const maquininha = decimal(
    entrada.percentualMaquininha,
    'Taxa da maquininha',
  );
  const canal = decimal(entrada.percentualCanal, 'Taxa do canal');
  const taxasValidas = {
    BALCAO: maquininha.isZero() && canal.isZero(),
    MAQUININHA: canal.isZero(),
    IFOOD: true,
    WHATSAPP: maquininha.isZero(),
  };
  if (!taxasValidas[tipo])
    throw new ValorInvalidoError(
      'As taxas informadas não se aplicam a este canal.',
    );
  somarPercentuais(maquininha, canal);
}

function mapearCanal(canal: CanalVenda) {
  return {
    id: canal.id,
    tipo: canal.tipo,
    nome: canal.nome,
    percentualMaquininha: canal.percentualMaquininha.toFixed(),
    percentualCanal: canal.percentualCanal.toFixed(),
  };
}

export function canalParaDominio(
  canal: Pick<
    ReturnType<typeof mapearCanal>,
    'tipo' | 'percentualMaquininha' | 'percentualCanal'
  >,
): CanalDeVenda {
  switch (canal.tipo) {
    case 'BALCAO':
      return new Balcao();
    case 'MAQUININHA':
      return new Maquininha(canal.percentualMaquininha);
    case 'IFOOD':
      return new Ifood(canal.percentualCanal, canal.percentualMaquininha);
    case 'WHATSAPP':
      return new WhatsApp(canal.percentualCanal);
  }
}

@Injectable()
class CanaisRepository {
  constructor(private readonly banco: BancoPrisma) {}

  listar(estabelecimentoId: string) {
    return this.banco.client.canalVenda.findMany({
      where: { estabelecimentoId },
      orderBy: { tipo: 'asc' },
    });
  }

  buscar(estabelecimentoId: string, id: string) {
    return this.banco.client.canalVenda.findUnique({
      where: { estabelecimentoId_id: { estabelecimentoId, id } },
    });
  }

  salvar(
    estabelecimentoId: string,
    tipo: TipoCanalVenda,
    entrada: z.infer<typeof canalSchema>,
  ) {
    return this.banco.client.canalVenda.upsert({
      where: { estabelecimentoId_tipo: { estabelecimentoId, tipo } },
      create: { estabelecimentoId, tipo, ...entrada },
      update: entrada,
    });
  }
}

@Injectable()
export class CanaisService {
  constructor(private readonly repositorio: CanaisRepository) {}

  async listar(estabelecimentoId: string) {
    return (await this.repositorio.listar(estabelecimentoId)).map(mapearCanal);
  }

  async buscar(estabelecimentoId: string, id: string) {
    const dado = await this.repositorio.buscar(estabelecimentoId, id);
    if (!dado)
      throw new RecursoNaoEncontradoError('Canal de venda não encontrado.');
    return mapearCanal(dado);
  }

  async salvar(
    estabelecimentoId: string,
    tipo: TipoCanalVenda,
    entrada: z.infer<typeof canalSchema>,
  ) {
    validarTaxasDoCanal(tipo, entrada);
    return mapearCanal(
      await this.repositorio.salvar(estabelecimentoId, tipo, entrada),
    );
  }
}

@ApiTags('Canais de venda')
@ApiBearerAuth()
@Controller('canais')
class CanaisController {
  constructor(private readonly servico: CanaisService) {}

  @Get()
  listar(@Sessao() usuario: UsuarioSessao) {
    return this.servico.listar(usuario.estabelecimentoId);
  }

  @Put(':tipo')
  @SomenteAdmin()
  @ApiParam({ name: 'tipo', enum: tipoCanalSchema.options })
  @ApiBodyZod(canalSchema)
  salvar(
    @Sessao() usuario: UsuarioSessao,
    @Param('tipo', new ZodPipe(tipoCanalSchema)) tipo: TipoCanalVenda,
    @Body(new ZodPipe(canalSchema)) entrada: z.infer<typeof canalSchema>,
  ) {
    return this.servico.salvar(usuario.estabelecimentoId, tipo, entrada);
  }
}

@Module({
  controllers: [CanaisController],
  providers: [CanaisService, CanaisRepository],
  exports: [CanaisService],
})
export class CanaisModule {}
