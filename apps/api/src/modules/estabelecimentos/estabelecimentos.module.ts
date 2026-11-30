import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Patch,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  ApiBodyZod,
  nomeSchema,
  percentualSchema,
  valorPositivoSchema,
  valorSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
import { RecursoNaoEncontradoError } from '../../domain/erros';
import type { ConfiguracaoCusto } from '../../generated/prisma/client';
import { Sessao, SomenteAdmin } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';

const estabelecimentoSchema = z.strictObject({ nome: nomeSchema });
const configuracaoSchema = z.strictObject({
  despesasFixasMensais: valorSchema,
  faturamentoMensal: valorPositivoSchema,
  percentualImpostos: percentualSchema,
  percentualMargemAlvo: percentualSchema,
});

export function mapearConfiguracao(registro: ConfiguracaoCusto) {
  return {
    despesasFixasMensais: registro.despesasFixasMensais.toFixed(),
    faturamentoMensal: registro.faturamentoMensal.toFixed(),
    percentualImpostos: registro.percentualImpostos.toFixed(),
    percentualMargemAlvo: registro.percentualMargemAlvo.toFixed(),
  };
}

@Injectable()
class EstabelecimentosRepository {
  constructor(private readonly banco: BancoPrisma) {}

  buscar(id: string) {
    return this.banco.client.estabelecimento.findUniqueOrThrow({
      where: { id },
      include: { configuracao: true },
    });
  }

  editar(id: string, nome: string) {
    return this.banco.client.estabelecimento.update({
      where: { id },
      data: { nome },
    });
  }

  buscarConfiguracao(estabelecimentoId: string) {
    return this.banco.client.configuracaoCusto.findUnique({
      where: { estabelecimentoId },
    });
  }

  salvarConfiguracao(
    estabelecimentoId: string,
    entrada: z.infer<typeof configuracaoSchema>,
  ) {
    return this.banco.client.configuracaoCusto.upsert({
      where: { estabelecimentoId },
      update: entrada,
      create: { estabelecimentoId, ...entrada },
    });
  }
}

@Injectable()
export class EstabelecimentosService {
  constructor(private readonly repositorio: EstabelecimentosRepository) {}

  async atual(id: string) {
    const { configuracao, ...registro } = await this.repositorio.buscar(id);
    return {
      ...registro,
      configuracao: configuracao ? mapearConfiguracao(configuracao) : null,
    };
  }

  editar(id: string, nome: string) {
    return this.repositorio.editar(id, nome);
  }

  async obterConfiguracao(id: string) {
    const registro = await this.repositorio.buscarConfiguracao(id);
    if (!registro)
      throw new RecursoNaoEncontradoError(
        'Configure os custos do estabelecimento primeiro.',
      );
    return mapearConfiguracao(registro);
  }

  async salvarConfiguracao(
    id: string,
    entrada: z.infer<typeof configuracaoSchema>,
  ) {
    return mapearConfiguracao(
      await this.repositorio.salvarConfiguracao(id, entrada),
    );
  }
}

@ApiTags('Estabelecimento')
@ApiBearerAuth()
@Controller('estabelecimentos/atual')
class EstabelecimentosController {
  constructor(private readonly servico: EstabelecimentosService) {}

  @Get()
  atual(@Sessao() usuario: UsuarioSessao) {
    return this.servico.atual(usuario.estabelecimentoId);
  }

  @Patch()
  @SomenteAdmin()
  @ApiBodyZod(estabelecimentoSchema)
  editar(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(estabelecimentoSchema))
    entrada: z.infer<typeof estabelecimentoSchema>,
  ) {
    return this.servico.editar(usuario.estabelecimentoId, entrada.nome);
  }

  @Put('configuracao')
  @SomenteAdmin()
  @ApiBodyZod(configuracaoSchema)
  configurar(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(configuracaoSchema))
    entrada: z.infer<typeof configuracaoSchema>,
  ) {
    return this.servico.salvarConfiguracao(usuario.estabelecimentoId, entrada);
  }
}

@Module({
  controllers: [EstabelecimentosController],
  providers: [EstabelecimentosService, EstabelecimentosRepository],
  exports: [EstabelecimentosService],
})
export class EstabelecimentosModule {}
