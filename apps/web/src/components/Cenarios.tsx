import { useState, type FormEvent } from 'react';
import { Campo, Erro, Janela } from './ui';
import { useConsulta } from '../hooks/useConsulta';
import { useAcao } from '../hooks/useAcao';
import { api } from '../lib/api';
import { decimalVisivel, lerDecimal, moeda, percentual } from '../lib/formatos';
import type { Calculo, Canal, Receita } from '../types';

function LinhaCanal({ receitaId, canal }: { receitaId: string; canal: Canal }) {
  const consulta = useConsulta<Calculo>(
    `/calculo/receitas/${receitaId}/canais/${canal.id}`,
  );
  const dado = consulta.dados;
  return (
    <tr>
      <th scope="row">{canal.nome}</th>
      {consulta.carregando || consulta.erro ? (
        <td colSpan={3}>
          {consulta.carregando ? (
            'Carregando…'
          ) : (
            <Erro mensagem={consulta.erro} />
          )}
        </td>
      ) : (
        <>
          <td>{moeda(dado?.precoSugerido)}</td>
          <td>{moeda(dado?.precoPraticado)}</td>
          <td>{percentual(dado?.percentualMargemReal)}</td>
        </>
      )}
    </tr>
  );
}

export function CompararCanais({
  receita,
  canais,
  fechar,
}: {
  receita: Receita;
  canais: Canal[];
  fechar(): void;
}) {
  return (
    <Janela titulo="Comparar canais" fechar={fechar}>
      <p className="texto-suave">{receita.nome}</p>
      <div className="tabela-scroll">
        <table>
          <thead>
            <tr>
              <th>Canal</th>
              <th>Sugerido</th>
              <th>Praticado</th>
              <th>Margem real</th>
            </tr>
          </thead>
          <tbody>
            {canais.map((canal) => (
              <LinhaCanal key={canal.id} receitaId={receita.id} canal={canal} />
            ))}
          </tbody>
        </table>
      </div>
    </Janela>
  );
}

export function SimularCenario({
  receita,
  calculo,
  rota,
  fechar,
}: {
  receita: Receita;
  calculo: Calculo;
  rota: string;
  fechar(): void;
}) {
  const [ingredienteId, setIngredienteId] = useState('');
  const [preco, setPreco] = useState('');
  const [margem, setMargem] = useState(
    decimalVisivel(calculo.percentualMargemAlvo),
  );
  const [maquininha, setMaquininha] = useState(
    decimalVisivel(calculo.canal.percentualMaquininha),
  );
  const [taxa, setTaxa] = useState(
    decimalVisivel(calculo.canal.percentualCanal),
  );
  const [resultado, setResultado] = useState<Calculo>();
  const acao = useAcao();
  const tipo = calculo.canal.tipo;
  const permiteMaquininha = tipo === 'MAQUININHA' || tipo === 'IFOOD';
  const permiteTaxa = tipo === 'IFOOD' || tipo === 'WHATSAPP';

  async function calcular(e: FormEvent) {
    e.preventDefault();
    setResultado(undefined);
    await acao.executar(async (token) => {
      const corpo = {
        percentualMargemAlvo: lerDecimal(margem, 'Margem desejada'),
        ...(permiteMaquininha && {
          percentualMaquininha: lerDecimal(maquininha, 'Taxa da maquininha'),
        }),
        ...(permiteTaxa && {
          percentualCanal: lerDecimal(taxa, 'Taxa do canal'),
        }),
        ...(ingredienteId && {
          ingrediente: {
            id: ingredienteId,
            precoEmbalagem: lerDecimal(preco, 'Preço do ingrediente'),
          },
        }),
      };
      setResultado(
        await api<Calculo>(`${rota}/simulacao`, {
          token,
          metodo: 'POST',
          corpo,
        }),
      );
    });
  }

  return (
    <Janela titulo="Simular cenário" fechar={fechar}>
      <p className="texto-suave">
        Teste valores para {calculo.canal.nome}. A simulação mantém os cadastros
        atuais.
      </p>
      <form className="pilha" onSubmit={(e) => void calcular(e)}>
        <div className="linha-campos">
          <Campo titulo="Margem desejada (%)">
            <input
              inputMode="decimal"
              required
              value={margem}
              onChange={(e) => {
                setMargem(e.target.value);
                setResultado(undefined);
              }}
            />
          </Campo>
          {permiteMaquininha && (
            <Campo titulo="Taxa da maquininha (%)">
              <input
                required
                inputMode="decimal"
                value={maquininha}
                onChange={(e) => {
                  setMaquininha(e.target.value);
                  setResultado(undefined);
                }}
              />
            </Campo>
          )}
          {permiteTaxa && (
            <Campo titulo="Taxa do canal (%)">
              <input
                required
                inputMode="decimal"
                value={taxa}
                onChange={(e) => {
                  setTaxa(e.target.value);
                  setResultado(undefined);
                }}
              />
            </Campo>
          )}
          <Campo titulo="Ingrediente para simular">
            <select
              value={ingredienteId}
              onChange={(e) => {
                const escolhido = receita.itens.find(
                  ({ ingrediente }) => ingrediente.id === e.target.value,
                );
                setIngredienteId(e.target.value);
                setPreco(
                  escolhido
                    ? decimalVisivel(escolhido.ingrediente.precoEmbalagem)
                    : '',
                );
                setResultado(undefined);
              }}
            >
              <option value="">Manter os valores dos ingredientes</option>
              {receita.itens.map(({ ingrediente }) => (
                <option key={ingrediente.id} value={ingrediente.id}>
                  {ingrediente.nome}
                </option>
              ))}
            </select>
          </Campo>
          {ingredienteId && (
            <Campo titulo="Preço simulado da embalagem (R$)">
              <input
                required
                inputMode="decimal"
                value={preco}
                onChange={(e) => {
                  setPreco(e.target.value);
                  setResultado(undefined);
                }}
              />
            </Campo>
          )}
        </div>
        <Erro mensagem={acao.erro} />
        <button className="botao" disabled={acao.ocupado}>
          {acao.ocupado ? 'Calculando…' : 'Calcular cenário'}
        </button>
      </form>
      {resultado && (
        <div className="tabela-scroll resultado-simulacao" role="status">
          <table>
            <thead>
              <tr>
                <th>Indicador</th>
                <th>Atual</th>
                <th>Simulado</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Custo direto por unidade</th>
                <td>{moeda(calculo.custoDiretoUnitario)}</td>
                <td>{moeda(resultado.custoDiretoUnitario)}</td>
              </tr>
              <tr>
                <th scope="row">Preço sugerido</th>
                <td>{moeda(calculo.precoSugerido)}</td>
                <td>
                  <strong>{moeda(resultado.precoSugerido)}</strong>
                </td>
              </tr>
              <tr>
                <th scope="row">Margem no preço praticado</th>
                <td>{percentual(calculo.percentualMargemReal)}</td>
                <td>{percentual(resultado.percentualMargemReal)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Janela>
  );
}
