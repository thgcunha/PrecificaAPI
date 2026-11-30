import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { decimal } from '../../domain/decimal';
import { RecursoNaoEncontradoError } from '../../domain/erros';
import { PrecificacaoService } from '../../domain/precificacao';
import { CustoReceitaService, type CustoReceita } from '../../domain/receita';
import { RelatoriosPrismaRepository } from '../../persistencia/relatorios.prisma';
import { Sessao } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';
import { canalParaDominio } from '../canais/canais.module';
import { mapearConfiguracao } from '../estabelecimentos/estabelecimentos.module';

@Injectable()
class RelatoriosService {
  private readonly custos = new CustoReceitaService();
  private readonly precificacao = new PrecificacaoService();

  constructor(private readonly repositorio: RelatoriosPrismaRepository) {}

  async precosPorCanal(estabelecimentoId: string) {
    const { resumo, configuracao, precos } =
      await this.repositorio.dadosParaMargens(estabelecimentoId);
    if (!configuracao)
      throw new RecursoNaoEncontradoError(
        'Configure os custos do estabelecimento primeiro.',
      );
    const config = mapearConfiguracao(configuracao);
    const percentualDespesasFixas =
      this.precificacao.calcularPercentualDespesasFixas(
        config.despesasFixasMensais,
        config.faturamentoMensal,
      );
    const custos = new Map<string, CustoReceita>();
    const margens = new Map(
      resumo.map(({ canalId }) => [
        canalId,
        { total: decimal('0', 'Margem acumulada'), quantidade: 0, abaixo: 0 },
      ]),
    );

    for (const { receita, canal, valor } of precos) {
      const grupo = margens.get(canal.id);
      if (!grupo) continue;
      const custo = custos.get(receita.id) ?? this.custos.calcular(receita);
      custos.set(receita.id, custo);

      const { percentualMargemReal } = this.precificacao.calcularMargemReal({
        custoDiretoUnitario: custo.custoDiretoUnitario,
        precoPraticado: valor,
        percentualImpostos: config.percentualImpostos,
        percentualDespesasFixas,
        canal: canalParaDominio(canal),
      });
      grupo.total = grupo.total.plus(percentualMargemReal);
      grupo.quantidade += 1;
      if (percentualMargemReal.lt(config.percentualMargemAlvo))
        grupo.abaixo += 1;
    }

    return {
      percentualMargemAlvo: config.percentualMargemAlvo,
      canais: resumo.map((linha) => {
        const grupo = margens.get(linha.canalId);
        return {
          ...linha,
          precosAbaixoDaMeta: grupo?.abaixo ?? 0,
          percentualMargemMedia: grupo?.quantidade
            ? grupo.total.div(String(grupo.quantidade)).toFixed(2)
            : null,
        };
      }),
    };
  }
}

@ApiTags('Relatórios')
@ApiBearerAuth()
@Controller('relatorios')
class RelatoriosController {
  constructor(private readonly servico: RelatoriosService) {}

  @Get('precos-por-canal')
  precos(@Sessao() usuario: UsuarioSessao) {
    return this.servico.precosPorCanal(usuario.estabelecimentoId);
  }
}

@Module({ controllers: [RelatoriosController], providers: [RelatoriosService] })
export class RelatoriosModule {}
