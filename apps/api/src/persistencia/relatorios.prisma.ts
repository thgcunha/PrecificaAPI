import { Prisma, type PrismaClient } from '../generated/prisma/client';
import type { RepositorioRelatorios, ResumoPrecosPorCanal } from './contratos';
import { mapearCanal } from './canais.prisma';
import { incluirItens, mapearReceita } from './receitas.prisma';

async function agrupar(
  cliente: Prisma.TransactionClient,
  estabelecimentoId: string,
) {
  const entrada = {
    by: ['canalVendaId'],
    orderBy: { canalVendaId: 'asc' },
    where: { estabelecimentoId, canalVenda: { ativo: true } },
    _count: { _all: true },
    _avg: { valor: true },
  } satisfies Prisma.PrecoPraticadoGroupByArgs;

  const consultarGrupos = cliente.precoPraticado.groupBy(entrada);
  const [canais, grupos] = await Promise.all([
    cliente.canalVenda.findMany({
      where: { estabelecimentoId, ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    }),
    consultarGrupos,
  ]);
  const porCanal = new Map(grupos.map((grupo) => [grupo.canalVendaId, grupo]));

  return canais.map((registro) => {
    const canal = mapearCanal(registro);
    const grupo = porCanal.get(canal.id);
    return {
      canalId: canal.id,
      nome: canal.nome,
      taxaNaoConfigurada: canal.taxaNaoConfigurada,
      quantidadeReceitasComPreco: grupo?._count._all ?? 0,
      precoMedio: grupo?._avg.valor?.toFixed(2) ?? null,
    };
  });
}

export class RelatoriosPrismaRepository implements RepositorioRelatorios {
  constructor(private readonly prisma: PrismaClient) {}

  async agruparPrecosPorCanal(
    estabelecimentoId: string,
  ): Promise<readonly ResumoPrecosPorCanal[]> {
    return this.prisma.$transaction((tx) => agrupar(tx, estabelecimentoId), {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    });
  }

  async dadosParaMargens(estabelecimentoId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const [resumo, configuracao, precos] = await Promise.all([
          agrupar(tx, estabelecimentoId),
          tx.configuracaoCusto.findUnique({ where: { estabelecimentoId } }),
          tx.precoPraticado.findMany({
            where: { estabelecimentoId, canalVenda: { ativo: true } },
            select: {
              valor: true,
              receita: { include: incluirItens },
              canalVenda: true,
            },
          }),
        ]);

        return {
          resumo,
          configuracao,
          precos: precos.map(({ valor, receita, canalVenda }) => ({
            valor: valor.toFixed(2),
            receita: mapearReceita(receita),
            canal: mapearCanal(canalVenda),
          })),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
}
