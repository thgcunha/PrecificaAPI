import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Campo, Erro, Marca } from '../components/ui';
import { useSessao } from '../hooks/sessao';
import { mensagemDeErro } from '../lib/api';

export function LoginPage() {
  const { sessao, entrar } = useSessao();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [visivel, setVisivel] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string>();
  if (sessao) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErro(undefined);
    setOcupado(true);
    try {
      await entrar(email.trim(), senha);
    } catch (erro) {
      setErro(mensagemDeErro(erro));
      setOcupado(false);
    }
  }

  return (
    <main className="login">
      <div className="login-foto" aria-hidden="true" />
      <section className="login-painel">
        <Marca />
        <div className="login-form">
          <h1>Entre na sua conta</h1>
          <p>Acesse seus ingredientes, receitas e preços por canal.</p>
          <form className="pilha" onSubmit={(e) => void submit(e)}>
            <Campo titulo="E-mail">
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
              />
            </Campo>
            <Campo titulo="Senha">
              <div className="senha">
                <input
                  type={visivel ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                />
                <button
                  className="botao-icone"
                  type="button"
                  aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setVisivel(!visivel)}
                >
                  {visivel ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </Campo>
            <Erro mensagem={erro} />
            <button className="botao" disabled={ocupado}>
              {ocupado ? 'Entrando…' : 'Entrar'} <ArrowRight size={19} />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
