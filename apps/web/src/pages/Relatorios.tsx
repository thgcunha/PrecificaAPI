import { ChartNoAxesCombined } from 'lucide-react';
import { Cabecalho, Estado } from '../components/ui';
import { useConsulta } from '../hooks/useConsulta';
import { moeda, percentual } from '../lib/formatos';
import type { Relatorio } from '../types';

export function RelatoriosPage() {
  const consulta = useConsulta<Relatorio>('/relatorios/precos-por-canal');
  const dados = consulta.dados;
  const abaixo = dados?.canais.reduce(
    (total, canal) => total + canal.precosAbaixoDaMeta,
    0,
  );
  return (
    <>
      <Cabecalho
        titulo="Relatórios"
        descricao="Compare os preços praticados e identifique vendas abaixo da margem desejada."
      />
      <Estado
        carregando={consulta.carregando}
        erro={consulta.erro}
        tentar={consulta.recarregar}
        vazio={
          dados?.canais.length === 0
            ? 'Ainda não há canais cadastrados.'
            : undefined
        }
      >
        {dados && (
          <>
            <section className="metricas">
              <div className="metrica">
                <ChartNoAxesCombined size={22} />
                <span>Preços abaixo da meta</span>
                <strong>{abaixo}</strong>
              </div>
              <div className="metrica">
                <span>Meta de margem</span>
                <strong>{percentual(dados.percentualMargemAlvo)}</strong>
              </div>
            </section>
            <section className="painel">
              <div className="tabela-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Canal</th>
                      <th>Receitas com preço</th>
                      <th>Preço médio</th>
                      <th>Margem média</th>
                      <th>Abaixo da meta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dados.canais.map((canal) => (
                      <tr key={canal.canalId}>
                        <td>
                          <strong>{canal.nome}</strong>
                        </td>
                        <td>{canal.quantidadeReceitasComPreco}</td>
                        <td>{moeda(canal.precoMedio)}</td>
                        <td>{percentual(canal.percentualMargemMedia)}</td>
                        <td>
                          <span
                            className={`etiqueta ${canal.precosAbaixoDaMeta ? 'etiqueta-amarela' : 'etiqueta-verde'}`}
                          >
                            {canal.precosAbaixoDaMeta}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </Estado>
    </>
  );
}
