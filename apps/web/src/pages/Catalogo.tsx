import { ArrowRight, BookOpen, Store } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Estado, Marca } from '../components/ui';
import { useConsulta } from '../hooks/useConsulta';
import { moeda } from '../lib/formatos';
import type { Catalogo } from '../types';

function ProdutoCatalogo({
  nome,
  descricao,
  preco,
}: Catalogo['produtos'][number]) {
  return (
    <li className="produto">
      <h3>{nome}</h3>
      {descricao && <p>{descricao}</p>}
      <strong>{moeda(preco)}</strong>
    </li>
  );
}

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
        <div className="catalogo-topo-conteudo">
          <span className="catalogo-negocio">
            <span aria-hidden="true">
              <Store size={20} />
            </span>
            {catalogo?.estabelecimento.nome ?? 'Catálogo de balcão'}
          </span>
          <Link className="botao botao-fantasma" to="/login">
            Área interna <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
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
                    <BookOpen size={17} aria-hidden="true" />
                    {catalogo.canal?.toLocaleLowerCase('pt-BR') === 'balcão'
                      ? 'Catálogo de balcão'
                      : catalogo.canal
                        ? `Catálogo · ${catalogo.canal}`
                        : 'Catálogo de produtos'}
                  </span>
                  <h1>{catalogo.estabelecimento.nome}</h1>
                </div>
              </header>
              <section aria-labelledby="catalogo-titulo">
                <div className="catalogo-secao">
                  <h2 id="catalogo-titulo">Produtos</h2>
                  <span>
                    {catalogo.produtos.length}{' '}
                    {catalogo.produtos.length === 1
                      ? 'produto disponível'
                      : 'produtos disponíveis'}
                  </span>
                </div>
                <Estado
                  carregando={false}
                  tentar={consulta.recarregar}
                  vazio={
                    catalogo.produtos.length
                      ? undefined
                      : 'Ainda não há produtos publicados.'
                  }
                >
                  <ul className="produtos">
                    {catalogo.produtos.map((produto) => (
                      <ProdutoCatalogo key={produto.nome} {...produto} />
                    ))}
                  </ul>
                </Estado>
              </section>
            </>
          )}
        </Estado>
      </main>
      <footer className="catalogo-rodape" aria-label="Tecnologia do catálogo">
        <Marca />
      </footer>
    </div>
  );
}
