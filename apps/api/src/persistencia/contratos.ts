import type { Repository } from '../common/repository';
import type { EntradaDecimal } from '../domain/decimal';
import type { Ingrediente, ItemReceita } from '../domain/ingrediente';
import type { EntradaCustoReceita } from '../domain/receita';
import type { Unidade } from '../domain/unidades';

export interface IngredienteCadastrado extends Ingrediente {
  readonly id: string;
  readonly nome: string;
  readonly precoEmbalagem: string;
  readonly atualizadoEm: Date | null;
  readonly custoReferencia: { valor: string; unidade: 'kg' | 'l' | 'un' };
}

export interface ItemReceitaCadastrado extends ItemReceita {
  readonly ingrediente: IngredienteCadastrado;
}

export interface ReceitaCadastrada extends EntradaCustoReceita {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string | null;
  readonly publicada: boolean;
  readonly itens: readonly ItemReceitaCadastrado[];
}

export interface RepositorioIngredientes extends Repository<IngredienteCadastrado> {
  criar(
    estabelecimentoId: string,
    dados: DadosIngrediente,
  ): Promise<IngredienteCadastrado>;
  editar(
    estabelecimentoId: string,
    id: string,
    dados: Omit<DadosIngrediente, 'precoEmbalagem'>,
  ): Promise<IngredienteCadastrado>;
  excluir(estabelecimentoId: string, id: string): Promise<unknown>;
  buscarVarios(
    estabelecimentoId: string,
    ids: string[],
  ): Promise<IngredienteCadastrado[]>;
  historico(
    estabelecimentoId: string,
    id: string,
  ): Promise<
    readonly { precoAnterior: string; precoNovo: string; registradoEm: Date }[]
  >;
  atualizarPreco(
    estabelecimentoId: string,
    id: string,
    preco: EntradaDecimal,
  ): Promise<IngredienteCadastrado>;
}

export interface RepositorioReceitas extends Repository<ReceitaCadastrada> {
  criar(
    estabelecimentoId: string,
    dados: DadosReceita,
  ): Promise<ReceitaCadastrada>;
  editar(
    estabelecimentoId: string,
    id: string,
    dados: DadosReceita,
  ): Promise<ReceitaCadastrada>;
  publicar(
    estabelecimentoId: string,
    id: string,
    publicada: boolean,
  ): Promise<ReceitaCadastrada>;
  excluir(estabelecimentoId: string, id: string): Promise<unknown>;
}

export interface ResumoPrecosPorCanal {
  readonly canalId: string;
  readonly taxaNaoConfigurada: boolean;
  readonly nome: string;
  readonly quantidadeReceitasComPreco: number;
  readonly precoMedio: string | null;
}

export interface RepositorioRelatorios {
  agruparPrecosPorCanal(
    estabelecimentoId: string,
  ): Promise<readonly ResumoPrecosPorCanal[]>;
}

export interface DadosIngrediente {
  readonly nome: string;
  readonly precoEmbalagem: string;
  readonly quantidadeEmbalagem: string;
  readonly unidadeEmbalagem: Unidade;
}

export interface DadosReceita {
  readonly nome: string;
  readonly descricao: string | null;
  readonly rendimentoTeorico: string;
  readonly percentualPerda: string;
  readonly custoEmbalagem: string;
  readonly custoGasEnergia: string;
  readonly custoMaoDeObra: string;
  readonly publicada: boolean;
  readonly itens: readonly {
    readonly ingredienteId: string;
    readonly quantidadeUsada: string;
    readonly unidadeUsada: Unidade;
    readonly fatorCorrecao: string;
  }[];
}
