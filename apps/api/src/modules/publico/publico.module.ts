import { Controller, Get, Injectable, Module, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodPipe } from '../../core/http/validacao';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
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
    const balcao = { canalVenda: { tipo: 'BALCAO' } } as const;
    return this.banco.client.estabelecimento.findUnique({
      where: { slug },
      select: {
        nome: true,
        slug: true,
        receitas: {
          where: { publicada: true, precosPraticados: { some: balcao } },
          orderBy: [{ nome: 'asc' }, { id: 'asc' }],
          select: {
            nome: true,
            descricao: true,
            precosPraticados: { where: balcao, select: { valor: true } },
          },
        },
      },
    });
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
