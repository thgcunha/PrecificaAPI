import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  ApiBodyZod,
  ApiPaginacao,
  fatorCorrecaoSchema,
  idSchema,
  nomeSchema,
  paginacaoSchema,
  percentualSchema,
  unidadeSchema,
  valorPositivoSchema,
  valorSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { RecursoNaoEncontradoError } from '../../domain/erros';
import { CustoReceitaService } from '../../domain/receita';
import type {
  RepositorioIngredientes,
  RepositorioReceitas,
} from '../../persistencia/contratos';
import { IngredientesPrismaRepository } from '../../persistencia/ingredientes.prisma';
import { ReceitasPrismaRepository } from '../../persistencia/receitas.prisma';
import { Sessao, SomenteAdmin } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';

const item = z.strictObject({
  ingredienteId: idSchema,
  quantidadeUsada: valorPositivoSchema,
  unidadeUsada: unidadeSchema,
  fatorCorrecao: fatorCorrecaoSchema.default('1'),
});
const receita = z.strictObject({
  nome: nomeSchema,
  descricao: z.string().trim().max(500).nullable().default(null),
  rendimentoTeorico: valorPositivoSchema,
  percentualPerda: percentualSchema.default('0'),
  custoEmbalagem: valorSchema.default('0'),
  custoGasEnergia: valorSchema.default('0'),
  custoMaoDeObra: valorSchema.default('0'),
  publicada: z.boolean().default(false),
  itens: z
    .array(item)
    .min(1)
    .max(100)
    .refine(
      (itens) =>
        new Set(itens.map(({ ingredienteId }) => ingredienteId)).size ===
        itens.length,
      { error: 'Cada ingrediente pode aparecer uma vez.' },
    ),
});
const publicacao = z.strictObject({ publicada: z.boolean() });

@Injectable()
class ReceitasService {
  private readonly custo = new CustoReceitaService();
  constructor(
    @Inject(ReceitasPrismaRepository)
    private readonly repositorio: RepositorioReceitas,
    @Inject(IngredientesPrismaRepository)
    private readonly ingredientes: RepositorioIngredientes,
  ) {}

  listar(
    estabelecimentoId: string,
    paginacao: z.infer<typeof paginacaoSchema>,
  ) {
    return this.repositorio.listar(estabelecimentoId, paginacao);
  }

  async buscar(estabelecimentoId: string, id: string) {
    const dado = await this.repositorio.buscarPorId(estabelecimentoId, id);
    if (!dado) throw new RecursoNaoEncontradoError('Receita não encontrada.');
    return dado;
  }

  private async validar(
    estabelecimentoId: string,
    entrada: z.infer<typeof receita>,
  ): Promise<void> {
    const registros = await this.ingredientes.buscarVarios(
      estabelecimentoId,
      entrada.itens.map((it) => it.ingredienteId),
    );
    const porId = new Map(registros.map((dado) => [dado.id, dado]));
    const itens = entrada.itens.map(
      ({ ingredienteId, quantidadeUsada, unidadeUsada, fatorCorrecao }) => {
        const ingrediente = porId.get(ingredienteId);
        if (!ingrediente)
          throw new RecursoNaoEncontradoError(
            'Um ingrediente da receita não foi encontrado.',
          );
        return {
          ingrediente,
          quantidadeUsada: {
            quantidade: quantidadeUsada,
            unidade: unidadeUsada,
          },
          fatorCorrecao,
        };
      },
    );
    this.custo.calcular({ ...entrada, itens });
  }

  async criar(estabelecimentoId: string, entrada: z.infer<typeof receita>) {
    await this.validar(estabelecimentoId, entrada);
    return this.repositorio.criar(estabelecimentoId, entrada);
  }

  async editar(
    estabelecimentoId: string,
    id: string,
    entrada: z.infer<typeof receita>,
  ) {
    await this.validar(estabelecimentoId, entrada);
    return this.repositorio.editar(estabelecimentoId, id, entrada);
  }

  publicar(estabelecimentoId: string, id: string, publicada: boolean) {
    return this.repositorio.publicar(estabelecimentoId, id, publicada);
  }

  async excluir(estabelecimentoId: string, id: string): Promise<void> {
    await this.repositorio.excluir(estabelecimentoId, id);
  }
}

@ApiTags('Receitas')
@ApiBearerAuth()
@Controller('receitas')
class ReceitasController {
  constructor(private readonly servico: ReceitasService) {}

  @Get()
  @ApiPaginacao()
  listar(
    @Sessao() usuario: UsuarioSessao,
    @Query(new ZodPipe(paginacaoSchema))
    paginacao: z.infer<typeof paginacaoSchema>,
  ) {
    return this.servico.listar(usuario.estabelecimentoId, paginacao);
  }

  @Get(':id')
  buscar(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
  ) {
    return this.servico.buscar(usuario.estabelecimentoId, id);
  }

  @Post()
  @SomenteAdmin()
  @ApiBodyZod(receita)
  criar(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(receita)) entrada: z.infer<typeof receita>,
  ) {
    return this.servico.criar(usuario.estabelecimentoId, entrada);
  }

  @Put(':id')
  @SomenteAdmin()
  @ApiBodyZod(receita)
  editar(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(receita)) entrada: z.infer<typeof receita>,
  ) {
    return this.servico.editar(usuario.estabelecimentoId, id, entrada);
  }

  @Patch(':id/publicacao')
  @SomenteAdmin()
  @ApiBodyZod(publicacao)
  publicar(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(publicacao)) entrada: z.infer<typeof publicacao>,
  ) {
    return this.servico.publicar(
      usuario.estabelecimentoId,
      id,
      entrada.publicada,
    );
  }

  @Delete(':id')
  @SomenteAdmin()
  @HttpCode(204)
  excluir(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
  ) {
    return this.servico.excluir(usuario.estabelecimentoId, id);
  }
}

@Module({ controllers: [ReceitasController], providers: [ReceitasService] })
export class ReceitasModule {}
