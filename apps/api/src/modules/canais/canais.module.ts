import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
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
  idSchema,
  nomeSchema,
  percentualSchema,
  valorSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
import { canalParaDominio, categoriasCanal } from '../../domain/canais';
import { modelosCanal } from '../../domain/catalogo-canais';
import { RecursoNaoEncontradoError } from '../../domain/erros';
import type { Prisma } from '../../generated/prisma/client';
import { mapearCanal } from '../../persistencia/canais.prisma';
import { Sessao, SomenteAdmin } from '../auth/acesso.guard';
import type { UsuarioSessao } from '../auth/usuarios.repository';

const canalSchema = z.strictObject({
  nome: nomeSchema,
  tipo: z.enum(categoriasCanal),
  comissao: percentualSchema.default('0'),
  taxaPagamento: percentualSchema.default('0'),
  taxaEntrega: percentualSchema.default('0'),
  mensalidade: valorSchema.nullable().default(null),
  ordem: z.number().int().min(0).max(10000).default(1000),
  ativo: z.boolean().default(true),
});
const statusSchema = z.strictObject({ ativo: z.boolean() });
const preferenciasSchema = z.strictObject({
  canalPadraoId: idSchema.nullable(),
  canalCatalogoId: idSchema.nullable(),
});
const modeloSchema = z.strictObject({ modelo: z.string().max(40) });
const consultaTodosSchema = z.enum(['true', 'false']).optional();

type EntradaCanal = z.infer<typeof canalSchema>;
type Preferencias = z.infer<typeof preferenciasSchema>;
const chaveCanal = (estabelecimentoId: string, id: string) => ({
  estabelecimentoId_id: { estabelecimentoId, id },
});

@Injectable()
class CanaisRepository {
  constructor(private readonly banco: BancoPrisma) {}

  listar(estabelecimentoId: string, todos: boolean) {
    return this.banco.client.canalVenda.findMany({
      where: { estabelecimentoId, ...(!todos && { ativo: true }) },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }, { id: 'asc' }],
    });
  }

  buscar(estabelecimentoId: string, id: string) {
    return this.banco.client.canalVenda.findUnique({
      where: chaveCanal(estabelecimentoId, id),
    });
  }

  criar(estabelecimentoId: string, dados: EntradaCanal) {
    return this.banco.client.canalVenda.create({
      data: { estabelecimentoId, ...dados },
    });
  }

  alterar(
    estabelecimentoId: string,
    id: string,
    dados: EntradaCanal | { ativo: boolean },
  ) {
    return this.transacao(estabelecimentoId, async (tx) => {
      const canal = await tx.canalVenda.update({
        where: chaveCanal(estabelecimentoId, id),
        data: dados,
      });
      if (!canal.ativo)
        await this.limparPreferencias(tx, estabelecimentoId, id);
      return canal;
    });
  }

  salvarModelo(
    estabelecimentoId: string,
    modelo: (typeof modelosCanal)[number],
    ordem: number,
  ) {
    return this.transacao(estabelecimentoId, (tx) =>
      tx.canalVenda.upsert({
        where: {
          estabelecimentoId_modelo: {
            estabelecimentoId,
            modelo: modelo.modelo,
          },
        },
        create: { estabelecimentoId, ...modelo, ativo: true, ordem },
        update: { ativo: true },
      }),
    );
  }

  excluir(estabelecimentoId: string, id: string) {
    return this.transacao(estabelecimentoId, async (tx) => {
      const usados = await tx.precoPraticado.count({
        where: { estabelecimentoId, canalVendaId: id },
      });
      if (usados)
        throw new ConflictException(
          'Este canal tem preços praticados. Desative-o para manter os registros.',
        );
      await this.limparPreferencias(tx, estabelecimentoId, id);
      await tx.canalVenda.delete({ where: chaveCanal(estabelecimentoId, id) });
    });
  }

  preferencias(estabelecimentoId: string, entrada: Preferencias) {
    return this.transacao(estabelecimentoId, async (tx) => {
      const ids = [
        ...new Set(
          Object.values(entrada).filter((id): id is string => id !== null),
        ),
      ];
      const validos = await tx.canalVenda.count({
        where: { estabelecimentoId, ativo: true, id: { in: ids } },
      });
      if (validos !== ids.length)
        throw new RecursoNaoEncontradoError(
          'Escolha canais de venda ativos deste estabelecimento.',
        );
      return tx.estabelecimento.update({
        where: { id: estabelecimentoId },
        data: entrada,
        select: { canalPadraoId: true, canalCatalogoId: true },
      });
    });
  }

  private async limparPreferencias(
    tx: Prisma.TransactionClient,
    estabelecimentoId: string,
    id: string,
  ) {
    await tx.estabelecimento.updateMany({
      where: { id: estabelecimentoId, canalPadraoId: id },
      data: { canalPadraoId: null },
    });
    await tx.estabelecimento.updateMany({
      where: { id: estabelecimentoId, canalCatalogoId: id },
      data: { canalCatalogoId: null },
    });
  }

  private transacao<T>(
    estabelecimentoId: string,
    executar: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    return this.banco.client.$transaction(async (tx) => {
      // Preferências e mudanças de disponibilidade disputam a mesma linha do estabelecimento.
      await tx.$queryRaw`SELECT "id" FROM "Estabelecimento" WHERE "id" = ${estabelecimentoId}::uuid FOR UPDATE`;
      return executar(tx);
    });
  }
}

@Injectable()
export class CanaisService {
  constructor(private readonly repositorio: CanaisRepository) {}

  async listar(estabelecimentoId: string, todos = false) {
    return (await this.repositorio.listar(estabelecimentoId, todos)).map(
      mapearCanal,
    );
  }

  async buscar(estabelecimentoId: string, id: string, aceitarInativo = false) {
    const dado = await this.repositorio.buscar(estabelecimentoId, id);
    if (!dado || (!aceitarInativo && !dado.ativo))
      throw new RecursoNaoEncontradoError(
        'Canal de venda ativo não encontrado.',
      );
    return mapearCanal(dado);
  }

  async criar(estabelecimentoId: string, entrada: EntradaCanal) {
    canalParaDominio(entrada).calcularTaxas();
    return mapearCanal(
      await this.repositorio.criar(estabelecimentoId, entrada),
    );
  }

  async salvar(estabelecimentoId: string, id: string, entrada: EntradaCanal) {
    canalParaDominio(entrada).calcularTaxas();
    return mapearCanal(
      await this.repositorio.alterar(estabelecimentoId, id, entrada),
    );
  }

  async ativar(estabelecimentoId: string, id: string, ativo: boolean) {
    return mapearCanal(
      await this.repositorio.alterar(estabelecimentoId, id, { ativo }),
    );
  }

  async adicionarModelo(estabelecimentoId: string, codigo: string) {
    const indice = modelosCanal.findIndex(({ modelo }) => modelo === codigo);
    const modelo = modelosCanal[indice];
    if (!modelo)
      throw new RecursoNaoEncontradoError('Modelo de canal não encontrado.');
    return mapearCanal(
      await this.repositorio.salvarModelo(
        estabelecimentoId,
        modelo,
        indice * 10,
      ),
    );
  }

  preferencias(estabelecimentoId: string, entrada: Preferencias) {
    return this.repositorio.preferencias(estabelecimentoId, entrada);
  }

  excluir(estabelecimentoId: string, id: string) {
    return this.repositorio.excluir(estabelecimentoId, id);
  }
}

@ApiTags('Canais de venda')
@ApiBearerAuth()
@Controller('canais')
class CanaisController {
  constructor(private readonly servico: CanaisService) {}

  @Get()
  listar(
    @Sessao() usuario: UsuarioSessao,
    @Query('todos', new ZodPipe(consultaTodosSchema)) todos?: string,
  ) {
    return this.servico.listar(usuario.estabelecimentoId, todos === 'true');
  }

  @Get('modelos')
  modelos() {
    return modelosCanal;
  }

  @Post('modelos')
  @SomenteAdmin()
  @ApiBodyZod(modeloSchema)
  adicionarModelo(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(modeloSchema)) entrada: z.infer<typeof modeloSchema>,
  ) {
    return this.servico.adicionarModelo(
      usuario.estabelecimentoId,
      entrada.modelo,
    );
  }

  @Patch('preferencias')
  @SomenteAdmin()
  @ApiBodyZod(preferenciasSchema)
  preferencias(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(preferenciasSchema)) entrada: Preferencias,
  ) {
    return this.servico.preferencias(usuario.estabelecimentoId, entrada);
  }

  @Get(':id')
  buscar(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
  ) {
    return this.servico.buscar(usuario.estabelecimentoId, id, true);
  }

  @Post()
  @SomenteAdmin()
  @ApiBodyZod(canalSchema)
  criar(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(canalSchema)) entrada: EntradaCanal,
  ) {
    return this.servico.criar(usuario.estabelecimentoId, entrada);
  }

  @Put(':id')
  @SomenteAdmin()
  @ApiBodyZod(canalSchema)
  salvar(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(canalSchema)) entrada: EntradaCanal,
  ) {
    return this.servico.salvar(usuario.estabelecimentoId, id, entrada);
  }

  @Patch(':id/ativo')
  @SomenteAdmin()
  @ApiBodyZod(statusSchema)
  atualizarStatus(
    @Sessao() usuario: UsuarioSessao,
    @Param('id', new ZodPipe(idSchema)) id: string,
    @Body(new ZodPipe(statusSchema)) entrada: z.infer<typeof statusSchema>,
  ) {
    return this.servico.ativar(usuario.estabelecimentoId, id, entrada.ativo);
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
  controllers: [CanaisController],
  providers: [CanaisService, CanaisRepository],
  exports: [CanaisService],
})
export class CanaisModule {}
