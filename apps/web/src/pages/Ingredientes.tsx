import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  Busca,
  Cabecalho,
  Campo,
  Erro,
  Estado,
  Janela,
  Paginacao,
} from '../components/ui';
import { useSessao } from '../hooks/sessao';
import { useAcao } from '../hooks/useAcao';
import { useConsulta } from '../hooks/useConsulta';
import { api, rotaPaginada } from '../lib/api';
import {
  decimalVisivel,
  exigirPositivo,
  lerDecimal,
  moeda,
} from '../lib/formatos';
import type { AlteracaoPreco, Ingrediente, Pagina, Unidade } from '../types';

const unidades: Unidade[] = ['g', 'kg', 'ml', 'l', 'un'];
type Edicao =
  | { modo: 'criar' }
  | {
      modo: 'editar' | 'preco' | 'historico' | 'excluir';
      ingrediente: Ingrediente;
    };

function Formulario({
  edicao,
  fechar,
  aoSalvar,
}: {
  edicao: Exclude<Edicao, { modo: 'historico' }>;
  fechar(): void;
  aoSalvar(): void;
}) {
  const item = 'ingrediente' in edicao ? edicao.ingrediente : undefined;
  const [nome, setNome] = useState(item?.nome ?? '');
  const [quantidade, setQuantidade] = useState(
    decimalVisivel(item?.embalagem.quantidade ?? '1'),
  );
  const [unidade, setUnidade] = useState<Unidade>(
    item?.embalagem.unidade ?? 'kg',
  );
  const [preco, setPreco] = useState(
    item ? decimalVisivel(item.precoEmbalagem) : '',
  );
  const acao = useAcao();
  const modo = edicao.modo;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const ok = await acao.executar((token) => {
      const rota = item ? `/ingredientes/${item.id}` : '/ingredientes';
      if (modo === 'excluir') return api(rota, { token, metodo: 'DELETE' });
      if (modo === 'preco')
        return api(`${rota}/preco`, {
          token,
          metodo: 'PATCH',
          corpo: { precoEmbalagem: lerDecimal(preco, 'Preço') },
        });
      const dados = {
        nome: nome.trim(),
        quantidadeEmbalagem: exigirPositivo(quantidade, 'Quantidade'),
        unidadeEmbalagem: unidade,
      };
      return api(rota, {
        token,
        metodo: item ? 'PUT' : 'POST',
        corpo: item
          ? dados
          : { ...dados, precoEmbalagem: lerDecimal(preco, 'Preço') },
      });
    });
    if (ok) aoSalvar();
  }

  const titulo = {
    criar: 'Novo ingrediente',
    editar: 'Editar ingrediente',
    preco: 'Atualizar preço',
    excluir: 'Excluir ingrediente',
    historico: 'Histórico',
  }[modo];
  return (
    <Janela titulo={titulo} fechar={fechar}>
      <form className="pilha" onSubmit={(e) => void salvar(e)}>
        {(modo === 'criar' || modo === 'editar') && (
          <>
            <Campo titulo="Nome do ingrediente">
              <input
                required
                maxLength={120}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </Campo>
            <div className="linha-campos">
              <Campo titulo="Quantidade da embalagem">
                <input
                  inputMode="decimal"
                  required
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                />
              </Campo>
              <Campo titulo="Unidade">
                <select
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value as Unidade)}
                >
                  {unidades.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </Campo>
            </div>
          </>
        )}
        {(modo === 'criar' || modo === 'preco') && (
          <Campo titulo="Preço da embalagem (R$)">
            <input
              required
              inputMode="decimal"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
            />
          </Campo>
        )}
        {modo === 'excluir' && (
          <p>
            Excluir <strong>{item?.nome}</strong> do cadastro?
          </p>
        )}
        <Erro mensagem={acao.erro} />
        <button
          className={`botao ${modo === 'excluir' ? 'botao-perigo' : ''}`}
          disabled={acao.ocupado}
        >
          {acao.ocupado
            ? 'Aguarde…'
            : modo === 'excluir'
              ? 'Excluir ingrediente'
              : 'Salvar ingrediente'}
        </button>
      </form>
    </Janela>
  );
}

function Historico({ item, fechar }: { item: Ingrediente; fechar(): void }) {
  const consulta = useConsulta<AlteracaoPreco[]>(
    `/ingredientes/${item.id}/historico`,
  );
  return (
    <Janela titulo={`Histórico de ${item.nome}`} fechar={fechar}>
      <Estado
        carregando={consulta.carregando}
        erro={consulta.erro}
        tentar={consulta.recarregar}
        vazio={
          consulta.dados?.length === 0
            ? 'Nenhuma alteração de preço registrada.'
            : undefined
        }
      >
        <ul className="historico">
          {consulta.dados?.map((linha, i) => (
            <li key={`${linha.registradoEm}-${i}`}>
              <strong>
                {moeda(linha.precoAnterior)} → {moeda(linha.precoNovo)}
              </strong>
              <span>
                {new Date(linha.registradoEm).toLocaleString('pt-BR')}
              </span>
            </li>
          ))}
        </ul>
      </Estado>
    </Janela>
  );
}

export function IngredientesPage() {
  const { sessao } = useSessao();
  const admin = sessao?.usuario.perfil === 'ADMIN';
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [status, setStatus] = useState('');
  const consulta = useConsulta<Pagina<Ingrediente>>(
    rotaPaginada('/ingredientes', pagina, busca),
  );
  const fechar = () => setEdicao(null);
  const salvar = () => {
    if (
      edicao?.modo === 'excluir' &&
      consulta.dados?.itens.length === 1 &&
      pagina > 1
    )
      setPagina(pagina - 1);
    setStatus(
      edicao?.modo === 'excluir'
        ? 'Ingrediente excluído.'
        : 'Ingrediente salvo.',
    );
    fechar();
    consulta.recarregar();
  };

  return (
    <>
      <Cabecalho
        titulo="Ingredientes"
        descricao="Gerencie insumos, embalagens e preços de compra."
        acao={
          admin && (
            <button
              className="botao"
              onClick={() => setEdicao({ modo: 'criar' })}
            >
              <Plus size={19} /> Novo ingrediente
            </button>
          )
        }
      />
      {status && (
        <p className="mensagem-ok" role="status">
          {status}
        </p>
      )}
      <section className="painel">
        <div className="barra-filtros">
          <Busca
            label="Buscar ingrediente"
            valor={busca}
            onChange={(v) => {
              setBusca(v);
              setPagina(1);
            }}
          />
        </div>
        <Estado
          carregando={consulta.carregando}
          erro={consulta.erro}
          tentar={consulta.recarregar}
          vazio={
            consulta.dados?.total === 0
              ? 'Nenhum ingrediente encontrado.'
              : undefined
          }
        >
          {consulta.dados && (
            <>
              <div className="tabela-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Ingrediente</th>
                      <th>Embalagem</th>
                      <th>Preço</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {consulta.dados.itens.map((ingrediente) => (
                      <tr key={ingrediente.id}>
                        <td>
                          <strong>{ingrediente.nome}</strong>
                        </td>
                        <td>
                          {decimalVisivel(ingrediente.embalagem.quantidade)}{' '}
                          {ingrediente.embalagem.unidade}
                        </td>
                        <td className="valor">
                          {moeda(ingrediente.precoEmbalagem)}
                        </td>
                        <td>
                          <div className="acoes-tabela">
                            {admin && (
                              <>
                                <button
                                  onClick={() =>
                                    setEdicao({ modo: 'editar', ingrediente })
                                  }
                                >
                                  Editar
                                </button>
                                <button
                                  onClick={() =>
                                    setEdicao({ modo: 'preco', ingrediente })
                                  }
                                >
                                  Preço
                                </button>
                              </>
                            )}
                            <button
                              onClick={() =>
                                setEdicao({ modo: 'historico', ingrediente })
                              }
                            >
                              Histórico
                            </button>
                            {admin && (
                              <button
                                className="texto-perigo"
                                onClick={() =>
                                  setEdicao({ modo: 'excluir', ingrediente })
                                }
                              >
                                Excluir
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Paginacao
                pagina={pagina}
                tamanho={consulta.dados.tamanho}
                total={consulta.dados.total}
                mudar={setPagina}
              />
            </>
          )}
        </Estado>
      </section>
      {edicao?.modo === 'historico' && 'ingrediente' in edicao ? (
        <Historico item={edicao.ingrediente} fechar={fechar} />
      ) : (
        edicao && (
          <Formulario edicao={edicao} fechar={fechar} aoSalvar={salvar} />
        )
      )}
    </>
  );
}
