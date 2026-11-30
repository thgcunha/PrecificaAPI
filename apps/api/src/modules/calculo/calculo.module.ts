import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  ApiBodyZod,
  idSchema,
  percentualSchema,
  valorSchema,
  precoPraticadoSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
import { formatarDinheiro } from '../../domain/dinheiro';
import {
  MargemContribuicaoInvalidaError,
  RecursoNaoEncontradoError,
} from '../../domain/erros';
import { PontoEquilibrioService } from '../../domain/ponto-equilibrio';
import { PrecificacaoService } from '../../domain/precificacao';
import { CustoReceitaService } from '../../domain/receita';
import { ReceitasPrismaRepository } from '../../persistencia/receitas.prisma';
import { Sessao, SomenteAdmin } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';
import {
  canalParaDominio,
  CanaisModule,
  CanaisService,
  validarTaxasDoCanal,
} from '../canais/canais.module';
import {
  EstabelecimentosModule,
  EstabelecimentosService,
} from '../estabelecimentos/estabelecimentos.module';

const precoSchema = z.strictObject({ valor: precoPraticadoSchema });
const simulacaoSchema = z
  .strictObject({
    percentualMargemAlvo: percentualSchema.optional(),
    percentualMaquininha: percentualSchema.optional(),
    percentualCanal: percentualSchema.optional(),
    ingrediente: z
      .strictObject({ id: idSchema, precoEmbalagem: valorSchema })
      .optional(),
  })
  .refine(
    (dados) => Object.values(dados).some((valor) => valor !== undefined),
    {
      error: 'Informe pelo menos um ajuste para simular.',
    },
  );

type EntradaSimulacao = z.infer<typeof simulacaoSchema>;

@Injectable()
class PrecosRepository {
  constructor(private readonly banco: BancoPrisma) {}

  async buscar(
    estabelecimentoId: string,
    receitaId: string,
    canalVendaId: string,
  ) {
    const dado = await this.banco.client.precoPraticado.findFirst({
      where: { estabelecimentoId, receitaId, canalVendaId },
      select: { valor: true },
    });
    return dado?.valor.toFixed(2) ?? null;
  }

  async salvar(
    estabelecimentoId: string,
    receitaId: string,
    canalVendaId: string,
    valor: string,
  ) {
    const dado = await this.banco.client.precoPraticado.upsert({
      where: {
        receitaId_canalVendaId: { receitaId, canalVendaId },
        estabelecimentoId,
      },
      create: { estabelecimentoId, receitaId, canalVendaId, valor },
      update: { valor },
      select: { valor: true, atualizadoEm: true },
    });
    return { valor: dado.valor.toFixed(2), atualizadoEm: dado.atualizadoEm };
  }
}

@Injectable()
class CalculoService {
  private readonly custos = new CustoReceitaService();
  private readonly precificacao = new PrecificacaoService();
  private readonly equilibrio = new PontoEquilibrioService();

  constructor(
    private readonly receitas: ReceitasPrismaRepository,
    private readonly canais: CanaisService,
    private readonly estabelecimentos: EstabelecimentosService,
    private readonly precos: PrecosRepository,
  ) {}

  private async buscarReceita(estabelecimentoId: string, receitaId: string) {
    const receita = await this.receitas.buscarPorId(
      estabelecimentoId,
      receitaId,
    );
    if (!receita)
      throw new RecursoNaoEncontradoError('Receita não encontrada.');
    return receita;
  }

  async calcular(
    estabelecimentoId: string,
    receitaId: string,
    canalId: string,
    simulacao?: EntradaSimulacao,
  ) {
    const [receita, canal, configuracao, precoPraticado] = await Promise.all([
      this.buscarReceita(estabelecimentoId, receitaId),
      this.canais.buscar(estabelecimentoId, canalId),
      this.estabelecimentos.obterConfiguracao(estabelecimentoId),
      this.precos.buscar(estabelecimentoId, receitaId, canalId),
    ]);
    const ajuste = simulacao?.ingrediente;
    if (
      ajuste &&
      !receita.itens.some(({ ingrediente }) => ingrediente.id === ajuste.id)
    ) {
      throw new RecursoNaoEncontradoError(
        'O ingrediente não pertence a esta receita.',
      );
    }
    const itens = ajuste
      ? receita.itens.map((item) =>
          item.ingrediente.id === ajuste.id
            ? {
                ...item,
                ingrediente: {
                  ...item.ingrediente,
                  precoEmbalagem: ajuste.precoEmbalagem,
                },
              }
            : item,
        )
      : receita.itens;
    const canalAjustado = {
      ...canal,
      percentualMaquininha:
        simulacao?.percentualMaquininha ?? canal.percentualMaquininha,
      percentualCanal: simulacao?.percentualCanal ?? canal.percentualCanal,
    };
    if (simulacao) validarTaxasDoCanal(canalAjustado.tipo, canalAjustado);
    const percentualMargemAlvo =
      simulacao?.percentualMargemAlvo ?? configuracao.percentualMargemAlvo;
    const custo = this.custos.calcular({ ...receita, itens });
    const percentualDespesasFixas =
      this.precificacao.calcularPercentualDespesasFixas(
        configuracao.despesasFixasMensais,
        configuracao.faturamentoMensal,
      );
    const entrada = {
      custoDiretoUnitario: custo.custoDiretoUnitario,
      percentualImpostos: configuracao.percentualImpostos,
      percentualDespesasFixas,
      canal: canalParaDominio(canalAjustado),
    };
    const sugestao = this.precificacao.calcularPrecoSugerido({
      ...entrada,
      percentualMargemDesejada: percentualMargemAlvo,
    });
    const reais = precoPraticado
      ? this.precificacao.calcularMargemReal({ ...entrada, precoPraticado })
      : null;

    let pontoEquilibrio = null;
    let motivoSemEquilibrio = null;
    if (precoPraticado) {
      try {
        const dado = this.equilibrio.calcular({
          ...entrada,
          precoPraticado,
          despesasFixasMensais: configuracao.despesasFixasMensais,
        });
        pontoEquilibrio = {
          unidadesPorMes: dado.unidadesPorMes.toFixed(),
          margemContribuicaoUnitaria: formatarDinheiro(
            dado.margemContribuicaoUnitaria,
          ),
        };
      } catch (erro) {
        if (!(erro instanceof MargemContribuicaoInvalidaError)) throw erro;
        motivoSemEquilibrio = erro.message;
      }
    }

    return {
      receitaId,
      canal: canalAjustado,
      rendimentoReal: custo.rendimentoReal.toFixed(),
      custoIngredientes: formatarDinheiro(custo.custoIngredientes),
      custoDiretoTotal: formatarDinheiro(custo.custoDiretoTotal),
      custoDiretoUnitario: formatarDinheiro(custo.custoDiretoUnitario),
      percentualDespesasFixas: percentualDespesasFixas.toFixed(2),
      percentualMargemAlvo,
      percentualTotal: sugestao.percentualTotal.toFixed(2),
      precoSugerido: sugestao.precoSugerido.toFixed(2),
      precoPraticado,
      lucroUnitario: reais ? formatarDinheiro(reais.lucroUnitario) : null,
      percentualMargemReal: reais?.percentualMargemReal.toFixed(2) ?? null,
      pontoEquilibrio,
      motivoSemEquilibrio,
    };
  }

  async salvarPreco(
    estabelecimentoId: string,
    receitaId: string,
    canalId: string,
    valor: string,
  ) {
    await Promise.all([
      this.buscarReceita(estabelecimentoId, receitaId),
      this.canais.buscar(estabelecimentoId, canalId),
    ]);
    return this.precos.salvar(estabelecimentoId, receitaId, canalId, valor);
  }
}

@ApiTags('Cálculo e preços')
@ApiBearerAuth()
@Controller('calculo/receitas/:receitaId/canais/:canalId')
class CalculoController {
  constructor(private readonly servico: CalculoService) {}

  @Get()
  calcular(
    @Sessao() usuario: UsuarioSessao,
    @Param('receitaId', new ZodPipe(idSchema)) receitaId: string,
    @Param('canalId', new ZodPipe(idSchema)) canalId: string,
  ) {
    return this.servico.calcular(usuario.estabelecimentoId, receitaId, canalId);
  }

  @Post('simulacao')
  @HttpCode(200)
  @ApiBodyZod(simulacaoSchema)
  simular(
    @Sessao() usuario: UsuarioSessao,
    @Param('receitaId', new ZodPipe(idSchema)) receitaId: string,
    @Param('canalId', new ZodPipe(idSchema)) canalId: string,
    @Body(new ZodPipe(simulacaoSchema)) entrada: EntradaSimulacao,
  ) {
    return this.servico.calcular(
      usuario.estabelecimentoId,
      receitaId,
      canalId,
      entrada,
    );
  }

  @Put('preco-praticado')
  @SomenteAdmin()
  @ApiBodyZod(precoSchema)
  salvarPreco(
    @Sessao() usuario: UsuarioSessao,
    @Param('receitaId', new ZodPipe(idSchema)) receitaId: string,
    @Param('canalId', new ZodPipe(idSchema)) canalId: string,
    @Body(new ZodPipe(precoSchema)) entrada: z.infer<typeof precoSchema>,
  ) {
    return this.servico.salvarPreco(
      usuario.estabelecimentoId,
      receitaId,
      canalId,
      entrada.valor,
    );
  }
}

@Module({
  imports: [CanaisModule, EstabelecimentosModule],
  controllers: [CalculoController],
  providers: [CalculoService, PrecosRepository],
})
export class CalculoModule {}
