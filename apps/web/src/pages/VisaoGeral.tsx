import {
  ArrowRight,
  Boxes,
  Calculator,
  ChefHat,
  ChartNoAxesCombined,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Cabecalho } from '../components/ui';
import { useSessao } from '../hooks/sessao';
import { useConsulta } from '../hooks/useConsulta';
import type { Ingrediente, Pagina, Receita, Relatorio } from '../types';

export function VisaoGeralPage() {
  const { sessao } = useSessao();
  const ingredientes = useConsulta<Pagina<Ingrediente>>(
    '/ingredientes?tamanho=1',
  );
  const receitas = useConsulta<Pagina<Receita>>('/receitas?tamanho=1');
  const relatorio = useConsulta<Relatorio>('/relatorios/precos-por-canal');
  const abaixo = relatorio.dados?.canais.reduce(
    (total, canal) => total + canal.precosAbaixoDaMeta,
    0,
  );
  const nome = sessao?.usuario.nome.split(/\s/u)[0];
  return (
    <>
      <Cabecalho
        titulo="Visão geral"
        descricao={
          nome
            ? `Olá, ${nome}. Acompanhe a precificação do seu estabelecimento.`
            : undefined
        }
      />
      <section className="metricas" aria-label="Resumo do estabelecimento">
        <Link className="metrica" to="/ingredientes">
          <Boxes size={22} />
          <span>Ingredientes</span>
          <strong>{ingredientes.dados?.total ?? '—'}</strong>
        </Link>
        <Link className="metrica" to="/receitas">
          <ChefHat size={22} />
          <span>Receitas</span>
          <strong>{receitas.dados?.total ?? '—'}</strong>
        </Link>
        <Link className="metrica" to="/relatorios">
          <ChartNoAxesCombined size={22} />
          <span>Preços abaixo da meta</span>
          <strong>{abaixo ?? '—'}</strong>
        </Link>
      </section>
      <section className="banner-interno">
        <div>
          <Calculator size={25} />
          <h2>Calcule o preço de venda</h2>
          <p>
            Escolha uma receita e veja o preço sugerido, a margem e o ponto de
            equilíbrio por canal.
          </p>
          <Link className="botao" to="/precificacao">
            Precificar receita <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
