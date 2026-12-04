import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Marca } from './ui';

export function LayoutAcesso({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao: string;
  children: ReactNode;
}) {
  return (
    <main className="login">
      <div className="login-visual">
        <img
          className="login-foto"
          src="/cozinha-login.webp"
          width={960}
          height={1440}
          loading="lazy"
          alt="Massas, ovos e balança em uma bancada de cozinha"
        />
      </div>
      <section className="login-painel" aria-labelledby="login-titulo">
        <div className="login-form">
          <Marca />
          <div className="login-apresentacao">
            <h1 id="login-titulo">{titulo}</h1>
            <p>{descricao}</p>
          </div>
          {children}
        </div>
        <footer className="login-rodape">
          <p>Projeto de Extensão UNIFAN · Engenharia de Software</p>
          <Link to="/privacidade">Aviso de Privacidade</Link>
        </footer>
      </section>
    </main>
  );
}
