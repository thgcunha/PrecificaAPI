import { Controller, Get, Injectable, Module, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodPipe } from '../../core/http/validacao';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
import { Prisma } from '../../generated/prisma/client';
import { RecursoNaoEncontradoError } from '../../domain/erros';
import { Publico } from '../auth/acesso.guard';

const slugSchema = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);

@Injectable()
class CatalogoRepository {
  constructor(private readonly banco: BancoPrisma) {}

  buscar(slug: string) {
    return this.banco.client.$transaction(
      async (tx) => {
        const estabelecimento = await tx.estabelecimento.findUnique({
          where: { slug },
          select: {
            id: true,
            nome: true,
            slug: true,
            canalCatalogo: { select: { id: true, nome: true, ativo: true } },
            canais: {
              where: { modelo: 'BALCAO', ativo: true },
              select: { id: true, nome: true },
              take: 1,
            },
          },
        });
        if (!estabelecimento) return null;
        const { id, nome, canalCatalogo, canais } = estabelecimento;
        const canal = canalCatalogo?.ativo ? canalCatalogo : canais[0];
        if (!canal) return { nome, slug, canal: null, receitas: [] };
        const receitas = await tx.receita.findMany({
          where: {
            estabelecimentoId: id,
            publicada: true,
            precosPraticados: { some: { canalVendaId: canal.id } },
          },
          orderBy: [{ nome: 'asc' }, { id: 'asc' }],
          select: {
            nome: true,
            descricao: true,
            precosPraticados: {
              where: { canalVendaId: canal.id },
              select: { valor: true },
            },
          },
        });
        return { nome, slug, canal: canal.nome, receitas };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
}

@Injectable()
class CatalogoService {
  constructor(private readonly repositorio: CatalogoRepository) {}

  async obter(slug: string) {
    const registro = await this.repositorio.buscar(slug);
    if (!registro)
      throw new RecursoNaoEncontradoError('Catálogo não encontrado.');
    return {
      estabelecimento: { nome: registro.nome, slug: registro.slug },
      canal: registro.canal,
      produtos: registro.receitas.flatMap(
        ({ nome, descricao, precosPraticados }) => {
          const [preco] = precosPraticados;
          return preco
            ? [{ nome, descricao, preco: preco.valor.toFixed(2) }]
            : [];
        },
      ),
    };
  }
}

@ApiTags('Catálogo público')
@Controller('publico')
class CatalogoController {
  constructor(private readonly servico: CatalogoService) {}

  @Get(':slug/catalogo')
  @Publico()
  obter(@Param('slug', new ZodPipe(slugSchema)) slug: string) {
    return this.servico.obter(slug);
  }
}

@Module({
  controllers: [CatalogoController],
  providers: [CatalogoService, CatalogoRepository],
})
export class PublicoModule {}
