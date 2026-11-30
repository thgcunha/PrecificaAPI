import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  CookingPot,
  Search,
} from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

export function Marca() {
  return (
    <div className="marca">
      <span className="marca-icone">
        <CookingPot size={23} />
      </span>
      <span>
        Precifica<span className="marca-ponto">.</span>
      </span>
    </div>
  );
}

export function Cabecalho({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
}) {
  return (
    <header className="cabecalho-pagina">
      <div>
        <h1>{titulo}</h1>
        {descricao && <p>{descricao}</p>}
      </div>
      {acao}
    </header>
  );
}

export function Erro({ mensagem }: { mensagem?: string }) {
  return mensagem ? (
    <p className="mensagem-erro" role="alert">
      <CircleAlert size={18} />
      <span>{mensagem}</span>
    </p>
  ) : null;
}

export function Estado({
  carregando,
  erro,
  tentar,
  vazio,
  children,
}: {
  carregando: boolean;
  erro?: string;
  tentar(): void;
  vazio?: string;
  children?: ReactNode;
}) {
  if (carregando)
    return (
      <p className="estado" role="status">
        Carregando…
      </p>
    );
  if (erro)
    return (
      <div className="estado">
        <Erro mensagem={erro} />
        <button className="botao botao-sec" onClick={tentar}>
          Tentar novamente
        </button>
      </div>
    );
  return vazio ? <p className="estado">{vazio}</p> : children;
}

export function Busca({
  valor,
  onChange,
  label,
}: {
  valor: string;
  onChange(v: string): void;
  label: string;
}) {
  return (
    <label className="busca">
      <Search size={18} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={valor}
        maxLength={120}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Paginacao({
  pagina,
  total,
  tamanho,
  mudar,
}: {
  pagina: number;
  total: number;
  tamanho: number;
  mudar(pagina: number): void;
}) {
  const paginas = Math.max(1, Math.ceil(total / tamanho));
  return (
    <footer className="paginacao">
      <span>
        {total} {total === 1 ? 'registro' : 'registros'}
      </span>
      <div>
        <button
          type="button"
          className="botao-icone"
          aria-label="Página anterior"
          disabled={pagina <= 1}
          onClick={() => mudar(pagina - 1)}
        >
          <ArrowLeft size={17} />
        </button>
        <span>
          Página {pagina} de {paginas}
        </span>
        <button
          type="button"
          className="botao-icone"
          aria-label="Próxima página"
          disabled={pagina >= paginas}
          onClick={() => mudar(pagina + 1)}
        >
          <ArrowRight size={17} />
        </button>
      </div>
    </footer>
  );
}

export function Campo({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <label className="campo">
      <span>{titulo}</span>
      {children}
    </label>
  );
}

export function Janela({
  titulo,
  fechar,
  children,
}: {
  titulo: string;
  fechar(): void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const elemento = ref.current;
    elemento?.showModal();
    return () => elemento?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="janela"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        fechar();
      }}
    >
      <div className="janela-cabecalho">
        <h2>{titulo}</h2>
        <button className="botao botao-sec" type="button" onClick={fechar}>
          Fechar
        </button>
      </div>
      {children}
    </dialog>
  );
}
