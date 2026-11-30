import { Calculator, CircleDollarSign, Package, Target } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CompararCanais, SimularCenario } from '../components/Cenarios';
import { Cabecalho, Campo, Erro, Estado } from '../components/ui';
import { useSessao } from '../hooks/sessao';
import { useAcao } from '../hooks/useAcao';
import { useConsulta } from '../hooks/useConsulta';
import { api } from '../lib/api';
import {
  decimalVisivel,
  exigirPositivo,
  moeda,
  percentual,
} from '../lib/formatos';
import type { Calculo, Canal, Receita } from '../types';

function PrecoEditavel({
  rota,
  preco,
  onSave,
}: {
  rota: string;
  preco: string | null;
  onSave(): void;
}) {
  const [valor, setValor] = useState(preco ? decimalVisivel(preco) : '');
  const acao = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (
      await acao.executar((token) =>
        api(`${rota}/preco-praticado`, {
          token,
          metodo: 'PUT',
          corpo: { valor: exigirPositivo(valor, 'Preço praticado', 2) },
        }),
      )
    )
      onSave();
  }

  return (
    <form className="form-inline" onSubmit={(e) => void salvar(e)}>
      <Campo titulo="Preço praticado (R$)">
        <input
          required
          inputMode="decimal"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="0,00"
        />
      </Campo>
      <button className="botao" disabled={acao.ocupado}>
        {acao.ocupado ? 'Salvando…' : 'Salvar preço'}
      </button>
      <Erro mensagem={acao.erro} />
    </form>
  );
}

export function PrecificacaoPage() {
  const { sessao } = useSessao();
  const admin = sessao?.usuario.perfil === 'ADMIN';
  const [params, setParams] = useSearchParams();
  const [canalEscolhido, setCanalEscolhido] = useState('');
  const [status, setStatus] = useState('');
  const [cenario, setCenario] = useState<'simular' | 'comparar' | null>(null);
  const receitas = useConsulta<Receita[]>('/receitas', { todos: true });
  const canais = useConsulta<Canal[]>('/canais');
  const receitaId =
    receitas.dados?.find((dado) => dado.id === params.get('receita'))?.id ??
    receitas.dados?.[0]?.id ??
    '';
  const canalId =
    canais.dados?.find((dado) => dado.id === canalEscolhido)?.id ??
    canais.dados?.[0]?.id ??
    '';
  const rota =
    receitaId && canalId
      ? `/calculo/receitas/${receitaId}/canais/${canalId}`
      : null;
  const consulta = useConsulta<Calculo>(rota);
  const dado = consulta.dados;
  const receitaEscolhida = receitas.dados?.find(({ id }) => id === receitaId);

  return (
    <>
      <Cabecalho
        titulo="Precificação"
        descricao="Calcule o preço de venda e acompanhe a margem por canal."
      />
      <section className="painel painel-interno">
        <Estado
          carregando={receitas.carregando || canais.carregando}
          erro={receitas.erro ?? canais.erro}
          tentar={() => {
            receitas.recarregar();
            canais.recarregar();
          }}
        >
          <div className="linha-campos">
            <Campo titulo="Receita">
              <select
                value={receitaId}
                onChange={(e) => {
                  setParams({ receita: e.target.value });
                  setStatus('');
                  setCenario(null);
                }}
              >
                <option value="" disabled>
                  Selecione uma receita
                </option>
                {receitas.dados?.map((receita) => (
                  <option key={receita.id} value={receita.id}>
                    {receita.nome}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo titulo="Canal de venda">
              <select
                value={canalId}
                onChange={(e) => {
                  setCanalEscolhido(e.target.value);
                  setStatus('');
                  setCenario(null);
                }}
              >
                <option value="" disabled>
                  Selecione um canal
                </option>
                {canais.dados?.map((canal) => (
                  <option key={canal.id} value={canal.id}>
                    {canal.nome}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          {(!receitas.dados?.length || !canais.dados?.length) && (
            <p className="estado">
              Cadastre uma <Link to="/receitas">receita</Link> e um canal em{' '}
              <Link to="/configuracoes">Configurações</Link>.
            </p>
          )}
        </Estado>
      </section>
      {status && (
        <p className="mensagem-ok" role="status">
          {status}
        </p>
      )}
      {rota && (
        <Estado
          carregando={consulta.carregando}
          erro={consulta.erro}
          tentar={consulta.recarregar}
        >
          {dado && (
            <>
              <section className="metricas" aria-label="Resumo de precificação">
                <div className="metrica">
                  <Package size={22} />
                  <span>Custo direto por unidade</span>
                  <strong>{moeda(dado.custoDiretoUnitario)}</strong>
                </div>
                <div className="metrica metrica-destaque">
                  <Calculator size={22} />
                  <span>Preço sugerido</span>
                  <strong>{moeda(dado.precoSugerido)}</strong>
                </div>
                <div className="metrica">
                  <Target size={22} />
                  <span>Margem real</span>
                  <strong>{percentual(dado.percentualMargemReal)}</strong>
                </div>
              </section>
              <section
                className="acoes-cenarios"
                aria-label="Cenários de preço"
              >
                {receitaEscolhida && (
                  <button
                    className="botao botao-sec"
                    type="button"
                    onClick={() => setCenario('simular')}
                  >
                    Simular cenário
                  </button>
                )}
                {receitaEscolhida && canais.dados?.length ? (
                  <button
                    className="botao botao-sec"
                    type="button"
                    onClick={() => setCenario('comparar')}
                  >
                    Comparar canais
                  </button>
                ) : null}
              </section>
              {cenario === 'simular' && receitaEscolhida && (
                <SimularCenario
                  receita={receitaEscolhida}
                  calculo={dado}
                  rota={rota}
                  fechar={() => setCenario(null)}
                />
              )}
              {cenario === 'comparar' && receitaEscolhida && canais.dados && (
                <CompararCanais
                  receita={receitaEscolhida}
                  canais={canais.dados}
                  fechar={() => setCenario(null)}
                />
              )}
              <section className="painel painel-interno">
                <h2>
                  <CircleDollarSign size={21} /> Preço de venda
                </h2>
                <dl className="detalhes">
                  <div>
                    <dt>Preço praticado</dt>
                    <dd>{moeda(dado.precoPraticado)}</dd>
                  </div>
                  <div>
                    <dt>Lucro por unidade</dt>
                    <dd>{moeda(dado.lucroUnitario)}</dd>
                  </div>
                  <div>
                    <dt>Margem desejada</dt>
                    <dd>{percentual(dado.percentualMargemAlvo)}</dd>
                  </div>
                  <div>
                    <dt>Despesas fixas sobre a venda</dt>
                    <dd>{percentual(dado.percentualDespesasFixas)}</dd>
                  </div>
                  <div>
                    <dt>Custo dos ingredientes</dt>
                    <dd>{moeda(dado.custoIngredientes)}</dd>
                  </div>
                  <div>
                    <dt>Rendimento após perdas</dt>
                    <dd>{decimalVisivel(dado.rendimentoReal)} un.</dd>
                  </div>
                  <div>
                    <dt>Ponto de equilíbrio mensal</dt>
                    <dd>
                      {dado.pontoEquilibrio
                        ? `${decimalVisivel(dado.pontoEquilibrio.unidadesPorMes)} un.`
                        : '—'}
                    </dd>
                  </div>
                </dl>
                {dado.motivoSemEquilibrio && (
                  <p className="aviso">{dado.motivoSemEquilibrio}</p>
                )}
                {admin && (
                  <PrecoEditavel
                    key={`${rota}:${dado.precoPraticado}`}
                    rota={rota}
                    preco={dado.precoPraticado}
                    onSave={() => {
                      setStatus('Preço praticado salvo.');
                      consulta.recarregar();
                    }}
                  />
                )}
              </section>
            </>
          )}
        </Estado>
      )}
    </>
  );
}
