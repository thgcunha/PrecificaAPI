import { CircleUserRound, KeyRound, Store, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { ContextoGestao } from '../components/Layout';
import { Cabecalho, Campo, Erro, Estado } from '../components/ui';
import { useSessao } from '../hooks/sessao';
import { useAcao } from '../hooks/useAcao';
import { useConsulta } from '../hooks/useConsulta';
import { api } from '../lib/api';
import { decimalVisivel, exigirPositivo, lerDecimal } from '../lib/formatos';
import type {
  Canal,
  ConfiguracaoCusto,
  Estabelecimento,
  Perfil,
  TipoCanal,
  Usuario,
} from '../types';

const campos = [
  ['despesasFixasMensais', 'Despesas fixas mensais (R$)'],
  ['faturamentoMensal', 'Faturamento mensal (R$)'],
  ['percentualImpostos', 'Impostos (%)'],
  ['percentualMargemAlvo', 'Margem desejada (%)'],
] as const;

function DadosNegocio({
  dados,
  atualizar,
}: {
  dados: Estabelecimento;
  atualizar(): void;
}) {
  const [nome, setNome] = useState(dados.nome);
  const acao = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (
      await acao.executar((token) =>
        api('/estabelecimentos/atual', {
          token,
          metodo: 'PATCH',
          corpo: { nome: nome.trim() },
        }),
      )
    )
      atualizar();
  }

  return (
    <form className="form-inline" onSubmit={(e) => void salvar(e)}>
      <Campo titulo="Nome do estabelecimento">
        <input
          value={nome}
          required
          maxLength={120}
          onChange={(e) => setNome(e.target.value)}
        />
      </Campo>
      <button className="botao" disabled={acao.ocupado}>
        Salvar nome
      </button>
      <Erro mensagem={acao.erro} />
    </form>
  );
}

function Custos({
  dados,
  atualizar,
}: {
  dados: ConfiguracaoCusto | null;
  atualizar(): void;
}) {
  const [form, setForm] = useState<ConfiguracaoCusto>(() => ({
    despesasFixasMensais: decimalVisivel(dados?.despesasFixasMensais ?? '0'),
    faturamentoMensal: decimalVisivel(dados?.faturamentoMensal ?? ''),
    percentualImpostos: decimalVisivel(dados?.percentualImpostos ?? '0'),
    percentualMargemAlvo: decimalVisivel(dados?.percentualMargemAlvo ?? '0'),
  }));
  const acao = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (
      await acao.executar((token) =>
        api('/estabelecimentos/atual/configuracao', {
          token,
          metodo: 'PUT',
          corpo: {
            despesasFixasMensais: lerDecimal(
              form.despesasFixasMensais,
              'Despesas fixas',
            ),
            faturamentoMensal: exigirPositivo(
              form.faturamentoMensal,
              'Faturamento',
            ),
            percentualImpostos: lerDecimal(form.percentualImpostos, 'Impostos'),
            percentualMargemAlvo: lerDecimal(
              form.percentualMargemAlvo,
              'Margem desejada',
            ),
          },
        }),
      )
    )
      atualizar();
  }
  return (
    <section className="painel painel-interno">
      <h2>
        <Wallet size={21} /> Custos e margem
      </h2>
      <form className="pilha" onSubmit={(e) => void salvar(e)}>
        <div className="linha-campos">
          {campos.map(([id, titulo]) => (
            <Campo key={id} titulo={titulo}>
              <input
                required
                inputMode="decimal"
                value={form[id]}
                onChange={(e) => setForm({ ...form, [id]: e.target.value })}
              />
            </Campo>
          ))}
        </div>
        <Erro mensagem={acao.erro} />
        <button className="botao" disabled={acao.ocupado}>
          Salvar custos
        </button>
      </form>
    </section>
  );
}

const nomeCanal: Record<TipoCanal, string> = {
  BALCAO: 'Balcão',
  MAQUININHA: 'Maquininha',
  IFOOD: 'iFood',
  WHATSAPP: 'WhatsApp',
};

function CanalForm({
  tipo,
  dado,
  atualizar,
}: {
  tipo: TipoCanal;
  dado?: Canal;
  atualizar(): void;
}) {
  const [nome, setNome] = useState(dado?.nome ?? nomeCanal[tipo]);
  const [maquininha, setMaquininha] = useState(
    decimalVisivel(dado?.percentualMaquininha ?? '0'),
  );
  const [canal, setCanal] = useState(
    decimalVisivel(dado?.percentualCanal ?? '0'),
  );
  const acao = useAcao();
  const temMaquininha = tipo === 'MAQUININHA' || tipo === 'IFOOD';
  const temCanal = tipo === 'IFOOD' || tipo === 'WHATSAPP';
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (
      await acao.executar((token) =>
        api(`/canais/${tipo}`, {
          token,
          metodo: 'PUT',
          corpo: {
            nome: nome.trim(),
            percentualMaquininha: temMaquininha
              ? lerDecimal(maquininha, 'Maquininha')
              : '0',
            percentualCanal: temCanal
              ? lerDecimal(canal, 'Taxa do canal')
              : '0',
          },
        }),
      )
    )
      atualizar();
  }
  return (
    <form className="pilha" onSubmit={(e) => void salvar(e)}>
      <div className="linha-campos tres">
        <Campo titulo="Nome do canal">
          <input
            required
            maxLength={120}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </Campo>
        {temMaquininha && (
          <Campo titulo="Taxa de maquininha (%)">
            <input
              inputMode="decimal"
              required
              value={maquininha}
              onChange={(e) => setMaquininha(e.target.value)}
            />
          </Campo>
        )}
        {temCanal && (
          <Campo
            titulo={
              tipo === 'WHATSAPP'
                ? 'Taxa de link de pagamento (%)'
                : 'Taxa do iFood (%)'
            }
          >
            <input
              inputMode="decimal"
              required
              value={canal}
              onChange={(e) => setCanal(e.target.value)}
            />
          </Campo>
        )}
      </div>
      <Erro mensagem={acao.erro} />
      <button className="botao" disabled={acao.ocupado}>
        Salvar canal
      </button>
    </form>
  );
}

function Canais({ aoSalvar }: { aoSalvar(): void }) {
  const consulta = useConsulta<Canal[]>('/canais');
  const [tipo, setTipo] = useState<TipoCanal>('BALCAO');
  const dado = consulta.dados?.find((canal) => canal.tipo === tipo);
  return (
    <section className="painel painel-interno">
      <h2>Canais de venda</h2>
      <Estado
        carregando={consulta.carregando}
        erro={consulta.erro}
        tentar={consulta.recarregar}
      >
        <div className="pilha">
          <Campo titulo="Canal para editar">
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoCanal)}
            >
              {Object.entries(nomeCanal).map(([id, nome]) => (
                <option value={id} key={id}>
                  {nome}
                </option>
              ))}
            </select>
          </Campo>
          <CanalForm
            key={tipo}
            tipo={tipo}
            dado={dado}
            atualizar={() => {
              consulta.recarregar();
              aoSalvar();
            }}
          />
        </div>
      </Estado>
    </section>
  );
}

function Usuarios({ aoSalvar }: { aoSalvar(): void }) {
  const consulta = useConsulta<Usuario[]>('/usuarios');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [perfil, setPerfil] = useState<Perfil>('OPERADOR');
  const acao = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (
      await acao.executar((token) =>
        api('/usuarios', {
          token,
          metodo: 'POST',
          corpo: { nome: nome.trim(), email: email.trim(), senha, perfil },
        }),
      )
    ) {
      setNome('');
      setEmail('');
      setSenha('');
      setPerfil('OPERADOR');
      consulta.recarregar();
      aoSalvar();
    }
  }
  return (
    <section className="painel painel-interno">
      <h2>
        <CircleUserRound size={21} /> Usuários
      </h2>
      <Estado
        carregando={consulta.carregando}
        erro={consulta.erro}
        tentar={consulta.recarregar}
      >
        <ul className="historico">
          {consulta.dados?.map((usuario) => (
            <li key={usuario.id}>
              <strong>{usuario.nome}</strong>
              <span>
                {usuario.email} · {usuario.perfil}
              </span>
            </li>
          ))}
        </ul>
      </Estado>
      <form className="pilha" onSubmit={(e) => void salvar(e)}>
        <div className="linha-campos">
          <Campo titulo="Nome do usuário">
            <input
              required
              maxLength={120}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </Campo>
          <Campo titulo="E-mail do usuário">
            <input
              required
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Campo>
          <Campo titulo="Senha provisória">
            <input
              required
              type="password"
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </Campo>
          <Campo titulo="Perfil">
            <select
              value={perfil}
              onChange={(e) => setPerfil(e.target.value as Perfil)}
            >
              <option value="OPERADOR">Operador</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </Campo>
        </div>
        <Erro mensagem={acao.erro} />
        <button className="botao" disabled={acao.ocupado}>
          Adicionar usuário
        </button>
      </form>
    </section>
  );
}

function Senha() {
  const { sair } = useSessao();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [senhaNova, setSenhaNova] = useState('');
  const acao = useAcao();
  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (
      await acao.executar(
        (token) =>
          api('/usuarios/me/senha', {
            token,
            metodo: 'PATCH',
            corpo: { senhaAtual, senhaNova },
          }),
        false,
      )
    )
      sair();
  }

  return (
    <section className="painel painel-interno">
      <h2>
        <KeyRound size={21} /> Minha senha
      </h2>
      <form className="pilha" onSubmit={(e) => void salvar(e)}>
        <div className="linha-campos">
          <Campo titulo="Senha atual">
            <input
              type="password"
              autoComplete="current-password"
              required
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
            />
          </Campo>
          <Campo titulo="Nova senha">
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
              value={senhaNova}
              onChange={(e) => setSenhaNova(e.target.value)}
            />
          </Campo>
        </div>
        <p className="texto-suave">
          Após a troca, entre novamente com a nova senha.
        </p>
        <Erro mensagem={acao.erro} />
        <button className="botao" disabled={acao.ocupado}>
          Trocar senha
        </button>
      </form>
    </section>
  );
}

export function ConfiguracoesPage() {
  const { sessao } = useSessao();
  const admin = sessao?.usuario.perfil === 'ADMIN';
  const estabelecimento = useOutletContext<ContextoGestao>();
  const [status, setStatus] = useState('');
  const atualizar = (mensagem: string) => {
    estabelecimento.recarregar();
    setStatus(mensagem);
  };

  return (
    <>
      <Cabecalho
        titulo="Configurações"
        descricao={
          admin
            ? 'Gerencie o estabelecimento, os canais de venda e os acessos.'
            : 'Gerencie a senha da sua conta.'
        }
      />
      {status && (
        <p className="mensagem-ok" role="status">
          {status}
        </p>
      )}
      {admin && (
        <>
          <Estado
            carregando={estabelecimento.carregando}
            erro={estabelecimento.erro}
            tentar={estabelecimento.recarregar}
          >
            {estabelecimento.dados && (
              <>
                <section className="painel painel-interno">
                  <h2>
                    <Store size={21} /> Estabelecimento
                  </h2>
                  <DadosNegocio
                    dados={estabelecimento.dados}
                    atualizar={() =>
                      atualizar('Nome do estabelecimento salvo.')
                    }
                  />
                </section>
                <Custos
                  dados={estabelecimento.dados.configuracao}
                  atualizar={() => atualizar('Configuração de custos salva.')}
                />
              </>
            )}
          </Estado>
          <Canais aoSalvar={() => setStatus('Canal salvo.')} />
          <Usuarios aoSalvar={() => setStatus('Usuário cadastrado.')} />
        </>
      )}
      <Senha />
    </>
  );
}
