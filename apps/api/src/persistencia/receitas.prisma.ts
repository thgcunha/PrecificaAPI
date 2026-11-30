import type { PaginatedResponse, Paginacao } from '../common/repository';
import { Prisma, type PrismaClient } from '../generated/prisma/client';
import type {
  DadosReceita,
  ReceitaCadastrada,
  RepositorioReceitas,
} from './contratos';
import { mapearIngrediente } from './ingredientes.prisma';
import { parametrosPaginacao } from './paginacao';

export const incluirItens = {
  itens: { include: { ingrediente: true }, orderBy: { ingredienteId: 'asc' } },
} satisfies Prisma.ReceitaInclude;

type RegistroReceita = Prisma.ReceitaGetPayload<{
  include: typeof incluirItens;
}>;

export function mapearReceita(registro: RegistroReceita): ReceitaCadastrada {
  return {
    id: registro.id,
    nome: registro.nome,
    descricao: registro.descricao,
    publicada: registro.publicada,
    rendimentoTeorico: registro.rendimentoTeorico.toFixed(),
    percentualPerda: registro.percentualPerda.toFixed(),
    custoEmbalagem: registro.custoEmbalagem.toFixed(),
    custoGasEnergia: registro.custoGasEnergia.toFixed(),
    custoMaoDeObra: registro.custoMaoDeObra.toFixed(),
    itens: registro.itens.map((item) => ({
      ingrediente: mapearIngrediente(item.ingrediente),
      quantidadeUsada: {
        quantidade: item.quantidadeUsada.toFixed(),
        unidade: item.unidadeUsada,
      },
      fatorCorrecao: item.fatorCorrecao.toFixed(),
    })),
  };
}

export class ReceitasPrismaRepository implements RepositorioReceitas {
  constructor(private readonly prisma: PrismaClient) {}

  async buscarPorId(
    estabelecimentoId: string,
    id: string,
  ): Promise<ReceitaCadastrada | null> {
    const registro = await this.prisma.receita.findUnique({
      where: { estabelecimentoId_id: { estabelecimentoId, id } },
      include: incluirItens,
    });
    return registro ? mapearReceita(registro) : null;
  }

  async criar(
    estabelecimentoId: string,
    { itens, ...dados }: DadosReceita,
  ): Promise<ReceitaCadastrada> {
    return this.prisma.$transaction(async (tx) => {
      const { id } = await tx.receita.create({
        data: { estabelecimentoId, ...dados },
      });
      await tx.itemReceita.createMany({
        data: itens.map((item) => ({
          ...item,
          estabelecimentoId,
          receitaId: id,
        })),
      });
      return mapearReceita(
        await tx.receita.findUniqueOrThrow({
          where: { id },
          include: incluirItens,
        }),
      );
    });
  }

  async editar(
    estabelecimentoId: string,
    id: string,
    { itens, ...dados }: DadosReceita,
  ): Promise<ReceitaCadastrada> {
    return this.prisma.$transaction(async (tx) => {
      const where = { estabelecimentoId_id: { estabelecimentoId, id } };
      await tx.receita.update({ where, data: dados });
      await tx.itemReceita.deleteMany({
        where: { receitaId: id, estabelecimentoId },
      });
      await tx.itemReceita.createMany({
        data: itens.map((item) => ({
          ...item,
          estabelecimentoId,
          receitaId: id,
        })),
      });
      return mapearReceita(
        await tx.receita.findUniqueOrThrow({ where, include: incluirItens }),
      );
    });
  }

  async publicar(
    estabelecimentoId: string,
    id: string,
    publicada: boolean,
  ): Promise<ReceitaCadastrada> {
    return mapearReceita(
      await this.prisma.receita.update({
        where: { estabelecimentoId_id: { estabelecimentoId, id } },
        data: { publicada },
        include: incluirItens,
      }),
    );
  }

  excluir(estabelecimentoId: string, id: string) {
    return this.prisma.receita.delete({
      where: { estabelecimentoId_id: { estabelecimentoId, id } },
    });
  }

  async listar(
    estabelecimentoId: string,
    paginacao: Paginacao,
  ): Promise<PaginatedResponse<ReceitaCadastrada>> {
    const { skip, take, busca } = parametrosPaginacao(paginacao);
    const where: Prisma.ReceitaWhereInput = {
      estabelecimentoId,
      ...(busca ? { nome: { contains: busca, mode: 'insensitive' } } : {}),
    };

    const [registros, total] = await this.prisma.$transaction(
      [
        this.prisma.receita.findMany({
          where,
          skip,
          take,
          include: incluirItens,
          orderBy: { nome: 'asc' },
        }),
        this.prisma.receita.count({ where }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    return {
      itens: registros.map(mapearReceita),
      pagina: paginacao.pagina,
      tamanho: take,
      total,
    };
  }
}
