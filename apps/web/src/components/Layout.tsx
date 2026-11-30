import {
  ArrowUpRight,
  Boxes,
  Calculator,
  ChartNoAxesCombined,
  ChefHat,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useConsulta } from '../hooks/useConsulta';
import { useSessao } from '../hooks/sessao';
import type { Estabelecimento } from '../types';
import { Marca } from './ui';

const links = [
  { to: '/', nome: 'Visão geral', Icone: LayoutDashboard },
  { to: '/ingredientes', nome: 'Ingredientes', Icone: Boxes },
  { to: '/receitas', nome: 'Receitas', Icone: ChefHat },
  { to: '/precificacao', nome: 'Precificação', Icone: Calculator },
  { to: '/relatorios', nome: 'Relatórios', Icone: ChartNoAxesCombined },
  { to: '/configuracoes', nome: 'Configurações', Icone: Settings },
];

export type ContextoGestao = ReturnType<typeof useConsulta<Estabelecimento>>;

export function Layout() {
  const { sessao, sair } = useSessao();
  const [menu, setMenu] = useState(false);
  const estabelecimento = useConsulta<Estabelecimento>(
    '/estabelecimentos/atual',
  );

  if (!sessao) return null;
  const iniciais = sessao.usuario.nome
    .split(/\s+/u)
    .slice(0, 2)
    .map((nome) => nome.charAt(0))
    .join('')
    .toUpperCase();

  return (
    <div className="app">
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <aside className={`sidebar ${menu ? 'sidebar-aberta' : ''}`}>
        <Link to="/" className="link-marca" onClick={() => setMenu(false)}>
          <Marca />
        </Link>
        <nav aria-label="Menu principal" id="menu-principal">
          {links.map(({ to, nome, Icone }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMenu(false)}
            >
              <Icone size={19} />
              <span>{nome}</span>
            </NavLink>
          ))}
        </nav>
        {estabelecimento.dados && (
          <Link
            className="catalogo-link"
            to={`/catalogo/${estabelecimento.dados.slug}`}
          >
            Catálogo público <ArrowUpRight size={17} />
          </Link>
        )}
      </aside>
      <div className="app-corpo">
        <header className="topo">
          <div className="topo-negocio">
            <button
              className="botao-icone menu-controle"
              type="button"
              aria-controls="menu-principal"
              aria-expanded={menu}
              aria-label={menu ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
            <span>{estabelecimento.dados?.nome ?? 'Área de gestão'}</span>
          </div>
          <div className="perfil">
            <span className="avatar" aria-hidden="true">
              {iniciais}
            </span>
            <div className="perfil-texto">
              <strong>{sessao.usuario.nome}</strong>
              <small>
                {sessao.usuario.perfil === 'ADMIN'
                  ? 'Administrador'
                  : 'Operador'}
              </small>
            </div>
            <button
              className="botao-icone"
              aria-label="Sair"
              title="Sair"
              type="button"
              onClick={sair}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main id="conteudo" className="conteudo">
          <Outlet context={estabelecimento} />
        </main>
      </div>
    </div>
  );
}
