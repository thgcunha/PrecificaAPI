import { ConflictException } from '@nestjs/common';
import type { PaginatedResponse, Paginacao } from '../common/repository';
import { decimalNaoNegativo, type EntradaDecimal } from '../domain/decimal';
import { converterUnidade } from '../domain/unidades';
import { RecursoNaoEncontradoError, ValorInvalidoError } from '../domain/erros';
import {
  Prisma,
  type Ingrediente,
  type PrismaClient,
} from '../generated/prisma/client';
import type {
  DadosIngrediente,
  IngredienteCadastrado,
  RepositorioIngredientes,
} from './contratos';
import { parametrosPaginacao } from './paginacao';

export function mapearIngrediente(
  registro: Ingrediente,
): IngredienteCadastrado {
  const referencia =
    registro.unidadeEmbalagem === 'g' || registro.unidadeEmbalagem === 'kg'
      ? 'kg'
      : registro.unidadeEmbalagem === 'ml' || registro.unidadeEmbalagem === 'l'
        ? 'l'
        : 'un';
  const quantidade = converterUnidade(
    {
      quantidade: registro.quantidadeEmbalagem.toFixed(),
      unidade: registro.unidadeEmbalagem,
    },
    referencia,
  );
  return {
    id: registro.id,
    nome: registro.nome,
    atualizadoEm: registro.atualizadoEm,
    custoReferencia: {
      valor: decimalNaoNegativo(
        registro.precoEmbalagem.toFixed(),
        'Preço da embalagem',
      )
        .div(quantidade)
        .toFixed(6),
      unidade: referencia,
    },
    precoEmbalagem: registro.precoEmbalagem.toFixed(),
    embalagem: {
      quantidade: registro.quantidadeEmbalagem.toFixed(),
      unidade: registro.unidadeEmbalagem,
    },
  };
}

export class IngredientesPrismaRepository implements RepositorioIngredientes {
  constructor(private readonly prisma: PrismaClient) {}

  async buscarPorId(
    estabelecimentoId: string,
    id: string,
  ): Promise<IngredienteCadastrado | null> {
    const registro = await this.prisma.ingrediente.findUnique({
      where: { estabelecimentoId_id: { estabelecimentoId, id } },
    });
    return registro ? mapearIngrediente(registro) : null;
  }

  async listar(
    estabelecimentoId: string,
    paginacao: Paginacao,
  ): Promise<PaginatedResponse<IngredienteCadastrado>> {
    const { skip, take, busca } = parametrosPaginacao(paginacao);
    const where: Prisma.IngredienteWhereInput = {
      estabelecimentoId,
      ...(busca ? { nome: { contains: busca, mode: 'insensitive' } } : {}),
    };

    const [registros, total] = await this.prisma.$transaction(
      [
        this.prisma.ingrediente.findMany({
          where,
          skip,
          take,
          orderBy: { nome: 'asc' },
        }),
        this.prisma.ingrediente.count({ where }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    return {
      itens: registros.map(mapearIngrediente),
      pagina: paginacao.pagina,
      tamanho: take,
      total,
    };
  }

  async criar(
    estabelecimentoId: string,
    dados: DadosIngrediente,
  ): Promise<IngredienteCadastrado> {
    return mapearIngrediente(
      await this.prisma.ingrediente.create({
        data: { estabelecimentoId, ...dados },
      }),
    );
  }

  async editar(
    estabelecimentoId: string,
    id: string,
    dados: Omit<DadosIngrediente, 'precoEmbalagem'>,
  ): Promise<IngredienteCadastrado> {
    const where = { estabelecimentoId_id: { estabelecimentoId, id } };
    return mapearIngrediente(
      await this.prisma.ingrediente.update({ where, data: dados }),
    );
  }

  async excluir(estabelecimentoId: string, id: string) {
    try {
      return await this.prisma.ingrediente.delete({
        where: { estabelecimentoId_id: { estabelecimentoId, id } },
      });
    } catch (erro) {
      if (
        !(erro instanceof Prisma.PrismaClientKnownRequestError) ||
        erro.code !== 'P2003'
      )
        throw erro;
      // A chave estrangeira é a garantia de integridade, inclusive se uma receita for criada em paralelo.
      const quantidade = await this.prisma.itemReceita.count({
        where: { estabelecimentoId, ingredienteId: id },
      });
      if (!quantidade) throw erro;
      throw new ConflictException(
        `Este ingrediente está em ${quantidade} ${quantidade === 1 ? 'receita' : 'receitas'}.`,
      );
    }
  }

  async buscarVarios(
    estabelecimentoId: string,
    ids: string[],
  ): Promise<IngredienteCadastrado[]> {
    const registros = await this.prisma.ingrediente.findMany({
      where: { estabelecimentoId, id: { in: ids } },
    });
    return registros.map(mapearIngrediente);
  }

  async historico(estabelecimentoId: string, id: string) {
    const registros = await this.prisma.historicoPrecoIngrediente.findMany({
      where: { ingredienteId: id, ingrediente: { estabelecimentoId } },
      orderBy: [{ registradoEm: 'desc' }, { id: 'asc' }],
      take: 50,
    });
    return registros.map(({ precoAnterior, precoNovo, registradoEm }) => ({
      precoAnterior: precoAnterior.toFixed(),
      precoNovo: precoNovo.toFixed(),
      registradoEm,
    }));
  }

  async atualizarPreco(
    estabelecimentoId: string,
    id: string,
    preco: EntradaDecimal,
  ): Promise<IngredienteCadastrado> {
    const novoPreco = decimalNaoNegativo(preco, 'Preço da embalagem');
    if (novoPreco.decimalPlaces() > 6 || novoPreco.gte('1000000000000')) {
      throw new ValorInvalidoError(
        'O preço da embalagem deve ter até 12 dígitos inteiros e 6 decimais.',
      );
    }
    const precoPersistido = novoPreco.toFixed();

    return this.prisma.$transaction(
      async (tx) => {
        // O bloqueio mantém a sequência do histórico quando duas alterações chegam juntas.
        const [anterior] = await tx.$queryRaw<
          { precoEmbalagem: Prisma.Decimal }[]
        >`
        SELECT "precoEmbalagem" FROM "Ingrediente"
        WHERE id = ${id}::uuid AND "estabelecimentoId" = ${estabelecimentoId}::uuid
        FOR UPDATE
      `;
        if (!anterior) {
          throw new RecursoNaoEncontradoError('Ingrediente não encontrado.');
        }

        const where = { estabelecimentoId_id: { estabelecimentoId, id } };
        if (anterior.precoEmbalagem.eq(precoPersistido)) {
          const atual = await tx.ingrediente.findUniqueOrThrow({ where });
          return mapearIngrediente(atual);
        }

        const atual = await tx.ingrediente.update({
          where,
          data: { precoEmbalagem: precoPersistido },
        });
        await tx.historicoPrecoIngrediente.create({
          data: {
            ingredienteId: id,
            precoAnterior: anterior.precoEmbalagem,
            precoNovo: atual.precoEmbalagem,
          },
        });

        return mapearIngrediente(atual);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }
}
