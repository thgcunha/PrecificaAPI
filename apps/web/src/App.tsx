import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SessaoProvider } from './hooks/SessaoProvider';
import { useSessao } from './hooks/sessao';
import { CatalogoPage } from './pages/Catalogo';
import { ConfiguracoesPage } from './pages/Configuracoes';
import { IngredientesPage } from './pages/Ingredientes';
import { LoginPage } from './pages/Login';
import { PrecificacaoPage } from './pages/Precificacao';
import { ReceitasPage } from './pages/Receitas';
import { RelatoriosPage } from './pages/Relatorios';
import { VisaoGeralPage } from './pages/VisaoGeral';

function Protegida() {
  const { sessao } = useSessao();
  return sessao ? <Layout /> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <SessaoProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/catalogo/:slug" element={<CatalogoPage />} />
          <Route element={<Protegida />}>
            <Route index element={<VisaoGeralPage />} />
            <Route path="/ingredientes" element={<IngredientesPage />} />
            <Route path="/receitas" element={<ReceitasPage />} />
            <Route path="/precificacao" element={<PrecificacaoPage />} />
            <Route path="/relatorios" element={<RelatoriosPage />} />
            <Route path="/configuracoes" element={<ConfiguracoesPage />} />
          </Route>
          <Route
            path="*"
            element={
              <main className="estado">
                <h1>Página não encontrada</h1>
                <Link className="botao" to="/">
                  Ir para o início
                </Link>
              </main>
            }
          />
        </Routes>
      </SessaoProvider>
    </BrowserRouter>
  );
}
