import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Estado, Marca } from '../components/ui';
import { useConsulta } from '../hooks/useConsulta';
import { moeda } from '../lib/formatos';
import type { Catalogo } from '../types';

export function CatalogoPage() {
  const { slug = '' } = useParams();
  const consulta = useConsulta<Catalogo>(
    `/publico/${encodeURIComponent(slug)}/catalogo`,
    { publica: true },
  );
  const catalogo = consulta.dados;
  return (
    <div className="catalogo-publico">
      <header className="catalogo-topo">
        <Link className="link-marca" to="/">
          <Marca />
        </Link>
        <Link className="botao botao-sec" to="/login">
          Área interna <ArrowUpRight size={16} />
        </Link>
      </header>
      <main className="catalogo-corpo">
        <Estado
          carregando={consulta.carregando}
          erro={consulta.erro}
          tentar={consulta.recarregar}
        >
          {catalogo && (
            <>
              <header className="catalogo-hero">
                <div>
                  <span>
                    <ShoppingBag size={16} /> Catálogo de balcão
                  </span>
                  <h1>{catalogo.estabelecimento.nome}</h1>
                </div>
              </header>
              <section aria-labelledby="catalogo-titulo">
                <h2 id="catalogo-titulo">Produtos</h2>
                {catalogo.produtos.length ? (
                  <ul className="produtos">
                    {catalogo.produtos.map(({ nome, descricao, preco }) => (
                      <li key={nome} className="produto">
                        <div>
                          <h3>{nome}</h3>
                          {descricao && <p>{descricao}</p>}
                        </div>
                        <strong>{moeda(preco)}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="estado">Ainda não há produtos publicados.</p>
                )}
              </section>
            </>
          )}
        </Estado>
      </main>
    </div>
  );
}
