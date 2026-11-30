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
  idSchema,
  nomeSchema,
  paginacaoSchema,
  unidadeSchema,
  valorPositivoSchema,
  valorSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { RecursoNaoEncontradoError } from '../../domain/erros';
import { converterUnidade } from '../../domain/unidades';
import type { RepositorioIngredientes } from '../../persistencia/contratos';
import { IngredientesPrismaRepository } from '../../persistencia/ingredientes.prisma';
import { Sessao, SomenteAdmin } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';

const editar = z.strictObject({
  nome: nomeSchema,
  quantidadeEmbalagem: valorPositivoSchema,
  unidadeEmbalagem: unidadeSchema,
});
const criar = editar.extend({ precoEmbalagem: valorSchema });
const preco = z.strictObject({ precoEmbalagem: valorSchema });

@Injectable()
class IngredientesService {
  constructor(
    @Inject(IngredientesPrismaRepository)
    private readonly repositorio: RepositorioIngredientes,
  ) {}

  listar(
    estabelecimentoId: string,
    paginacao: z.infer<typeof paginacaoSchema>,
  ) {
    return this.repositorio.listar(estabelecimentoId, paginacao);
  }

  async buscar(estabelecimentoId: string, id: string) {
    const ingrediente = await this.repositorio.buscarPorId(
      estabelecimentoId,
      id,
    );
    if (!ingrediente)
      throw new RecursoNaoEncontradoError('Ingrediente não encontrado.');
    return ingrediente;
  }

  criar(estabelecimentoId: string, entrada: z.infer<typeof criar>) {
    return this.repositorio.criar(estabelecimentoId, entrada);
  }

  async editar(
    estabelecimentoId: string,
    id: string,
    entrada: z.infer<typeof editar>,
  ) {
    const atual = await this.buscar(estabelecimentoId, id);
    // Uma mudança de dimensão invalidaria as medidas de receitas existentes.
    converterUnidade(
      { quantidade: '1', unidade: entrada.unidadeEmbalagem },
      atual.embalagem.unidade,
    );
    return this.repositorio.editar(estabelecimentoId, id, entrada);
  }

  atualizarPreco(
    estabelecimentoId: string,
    id: string,
    entrada: z.infer<typeof preco>,
  ) {
    return this.repositorio.atualizarPreco(
      estabelecimentoId,
      id,
      entrada.precoEmbalagem,
    );
  }

  async historico(estabelecimentoId: string, id: string) {
    await this.buscar(estabelecimentoId, id);
    return this.repositorio.historico(estabelecimentoId, id);
  }

  async excluir(estabelecimentoId: string, id: string): Promise<void> {
    await this.repositorio.excluir(estabelecimentoId, id);
  }
}

@ApiTags('Ingredientes')
@ApiBearerAuth()
@Controller('ingredientes')
class IngredientesController {
  constructor(private readonly servico: IngredientesService) {}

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
  @ApiBodyZod(criar)
  criar(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(criar)) entrada: z.infer<typeof criar>,
  ) {
    return this.servico.criar(usuario.estabelecimentoId, entrada);
  }

  @Put(':id')
  @SomenteAdmin()
  @ApiBodyZod(editar)
  editar(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(editar)) entrada: z.infer<typeof editar>,
  ) {
    return this.servico.editar(usuario.estabelecimentoId, id, entrada);
  }

  @Patch(':id/preco')
  @SomenteAdmin()
  @ApiBodyZod(preco)
  preco(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(preco)) entrada: z.infer<typeof preco>,
  ) {
    return this.servico.atualizarPreco(usuario.estabelecimentoId, id, entrada);
  }

  @Get(':id/historico')
  historico(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
  ) {
    return this.servico.historico(usuario.estabelecimentoId, id);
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

@Module({
  controllers: [IngredientesController],
  providers: [IngredientesService],
})
export class IngredientesModule {}
