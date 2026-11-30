import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { CONFIG_API, type ConfiguracaoApi } from '../src/core/configuracao';
import { configurarSwagger } from '../src/core/http/swagger';
import { BancoPrisma } from '../src/core/prisma/persistencia.module';

const bancoDeTeste = process.env.DATABASE_TEST_URL;
const suite = bancoDeTeste ? describe : describe.skip;

suite('API HTTP com PostgreSQL migrado e seed de demonstração', () => {
  let app: INestApplication | undefined;
  let baseUrl: string;
  let admin: string;
  let operador: string;
  let outroEstabelecimento: string;

  const suffix = randomBytes(5).toString('hex');

  function requisicao(
    rota: string,
    options: { method?: string; body?: unknown; token?: string } = {},
  ) {
    const headers = new Headers();
    if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
    if (options.body !== undefined)
      headers.set('Content-Type', 'application/json');
    return fetch(`${baseUrl}${rota}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  }

  async function json<T>(response: Response, status = 200): Promise<T> {
    expect(response.status).toBe(status);
    return (await response.json()) as T;
  }

  async function login(email: string, senha: string): Promise<string> {
    const response = await requisicao('/auth/login', {
      method: 'POST',
      body: { email, senha },
    });
    const corpo = await json<{ accessToken: string }>(response);
    expect(corpo.accessToken).toEqual(expect.any(String));
    return corpo.accessToken;
  }

  beforeAll(async () => {
    const senhaAdmin = process.env.SEED_ADMIN_PASSWORD;
    const senhaOperador = process.env.SEED_OPERADOR_PASSWORD;
    if (!bancoDeTeste || !senhaAdmin || !senhaOperador) {
      throw new Error(
        'Configure as variáveis do seed e DATABASE_TEST_URL para os testes HTTP.',
      );
    }
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CONFIG_API)
      .useValue({
        urlBanco: bancoDeTeste,
        jwtSecret: randomBytes(32).toString('hex'),
        origemWeb: 'http://localhost:5173',
        swagger: true,
      } satisfies ConfiguracaoApi)
      .compile();

    app = modulo.createNestApplication();
    configurarSwagger(app);
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();

    admin = await login('ADMIN@SALGADOS-DEMO.TEST', senhaAdmin);
    operador = await login('operador@salgados-demo.test', senhaOperador);
    outroEstabelecimento = await login(
      'admin@confeitaria-demo.test',
      senhaAdmin,
    );
  }, 20_000);

  afterAll(async () => {
    await app?.close();
  });

  it('publica o Swagger e documenta campos monetários como strings', async () => {
    const spec = await json<{
      paths: Record<
        string,
        {
          post?: { requestBody?: { content: Record<string, unknown> } };
          get?: unknown;
        }
      >;
    }>(await requisicao('/docs-json'));
    expect(spec.paths['/auth/login']?.post).toBeDefined();
    expect(
      spec.paths['/calculo/receitas/{receitaId}/canais/{canalId}']?.get,
    ).toBeDefined();
    expect(
      spec.paths['/ingredientes']?.post?.requestBody?.content[
        'application/json'
      ],
    ).toMatchObject({
      schema: { properties: { precoEmbalagem: { type: 'string' } } },
    });
    expect((await requisicao('/docs')).status).toBe(200);
  });

  it('nega login incorreto, falta de token e escrita pelo perfil operador', async () => {
    expect(
      (
        await requisicao('/auth/login', {
          method: 'POST',
          body: { email: 'admin@salgados-demo.test', senha: 'senha-incorreta' },
        })
      ).status,
    ).toBe(401);
    expect((await requisicao('/ingredientes')).status).toBe(401);
    expect(
      (await requisicao('/ingredientes', { token: 'token-invalido' })).status,
    ).toBe(401);
    expect((await requisicao('/usuarios', { token: operador })).status).toBe(
      403,
    );
    expect(
      (
        await requisicao('/ingredientes', {
          token: operador,
          method: 'POST',
          body: {},
        })
      ).status,
    ).toBe(403);
    const sessao = await json<{ perfil: string }>(
      await requisicao('/usuarios/me', { token: operador }),
    );
    expect(sessao.perfil).toBe('OPERADOR');
    expect(JSON.stringify(sessao)).not.toContain('senhaHash');
    const pagina = await json<{ total: number; itens: unknown[] }>(
      await requisicao('/ingredientes?pagina=1&tamanho=1&busca=Farinha', {
        token: operador,
      }),
    );
    expect(pagina.total).toBe(2);
    expect(pagina.itens).toHaveLength(1);
    expect(
      (await requisicao('/ingredientes?pagina=0', { token: operador })).status,
    ).toBe(400);
  });

  it('entrega somente produtos publicados com preço de balcão no catálogo público', async () => {
    const corpo = await json<{
      estabelecimento: object;
      produtos: Array<{ nome: string; descricao: string; preco: string }>;
    }>(await requisicao('/publico/salgados-demo/catalogo'));
    expect(corpo.estabelecimento).toEqual({
      nome: 'Cozinha Demo de Salgados',
      slug: 'salgados-demo',
    });
    expect(corpo.produtos).toEqual([
      {
        nome: 'Coxinha de frango',
        descricao: 'Produto fictício para demonstração da precificação.',
        preco: '3.50',
      },
    ]);
    expect(
      (await requisicao('/publico/catalogo-inexistente/catalogo')).status,
    ).toBe(404);
  });

  it('cadastra receita, valida isolamento e executa o cálculo, o histórico e o relatório', async () => {
    const dadosInsumo = {
      nome: `Insumo HTTP ${suffix}`,
      precoEmbalagem: '2.00',
      quantidadeEmbalagem: '1',
      unidadeEmbalagem: 'kg',
    };
    const invalido = await json<{ detalhes: { campo: string }[] }>(
      await requisicao('/ingredientes', {
        method: 'POST',
        token: admin,
        body: { ...dadosInsumo, precoEmbalagem: 2 },
      }),
      400,
    );
    expect(invalido.detalhes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'precoEmbalagem' }),
      ]),
    );

    const ingrediente = await json<{ id: string }>(
      await requisicao('/ingredientes', {
        method: 'POST',
        token: admin,
        body: dadosInsumo,
      }),
      201,
    );
    const rotaIngrediente = `/ingredientes/${ingrediente.id}`;
    const nome = `Receita HTTP ${suffix}`;
    const item = {
      ingredienteId: ingrediente.id,
      quantidadeUsada: '1000',
      unidadeUsada: 'g',
    };
    const dadosReceita = { nome, rendimentoTeorico: '1', itens: [item] };
    let rotaReceita: string | undefined;

    try {
      expect(
        (await requisicao(rotaIngrediente, { token: outroEstabelecimento }))
          .status,
      ).toBe(404);
      expect(
        (
          await requisicao('/receitas', {
            token: outroEstabelecimento,
            method: 'POST',
            body: dadosReceita,
          })
        ).status,
      ).toBe(404);
      const unidadeErrada = await json<{ codigo: string }>(
        await requisicao('/receitas', {
          token: admin,
          method: 'POST',
          body: { ...dadosReceita, itens: [{ ...item, unidadeUsada: 'ml' }] },
        }),
        422,
      );
      expect(unidadeErrada.codigo).toBe('UnidadeIncompativelError');

      const receita = await json<{ id: string }>(
        await requisicao('/receitas', {
          token: admin,
          method: 'POST',
          body: dadosReceita,
        }),
        201,
      );
      rotaReceita = `/receitas/${receita.id}`;
      const descricao = 'Receita HTTP editada';
      expect(
        await json(
          await requisicao(rotaReceita, {
            token: admin,
            method: 'PUT',
            body: { ...dadosReceita, descricao },
          }),
        ),
      ).toMatchObject({
        descricao,
        itens: [{ quantidadeUsada: { quantidade: '1000', unidade: 'g' } }],
      });
      const canais = await json<Array<{ id: string; tipo: string }>>(
        await requisicao('/canais', { token: operador }),
      );
      const balcao = canais.find(({ tipo }) => tipo === 'BALCAO');
      const maquininha = canais.find(({ tipo }) => tipo === 'MAQUININHA');
      if (!balcao || !maquininha)
        throw new Error('O seed deve preencher os dois canais.');

      const calcular = `/calculo/receitas/${receita.id}/canais/${maquininha.id}`;
      expect(
        await json(await requisicao(calcular, { token: operador })),
      ).toMatchObject({
        custoDiretoUnitario: '2.00',
        precoSugerido: '3.45',
        precoPraticado: null,
      });

      expect(
        await json(
          await requisicao(`${calcular}/simulacao`, {
            method: 'POST',
            token: operador,
            body: {
              percentualMargemAlvo: '25',
              ingrediente: { id: ingrediente.id, precoEmbalagem: '2.50' },
            },
          }),
        ),
      ).toMatchObject({ custoDiretoUnitario: '2.50', precoSugerido: '4.72' });
      expect(
        await json(await requisicao(calcular, { token: operador })),
      ).toMatchObject({ custoDiretoUnitario: '2.00', precoSugerido: '3.45' });

      const precoBalcao = `/calculo/receitas/${receita.id}/canais/${balcao.id}/preco-praticado`;
      expect(
        (
          await requisicao(precoBalcao, {
            token: admin,
            method: 'PUT',
            body: { valor: '1.00' },
          })
        ).status,
      ).toBe(200);
      expect(
        JSON.stringify(
          await json(await requisicao('/publico/salgados-demo/catalogo')),
        ),
      ).not.toContain(nome);
      expect(
        (
          await requisicao(`${rotaReceita}/publicacao`, {
            token: admin,
            method: 'PATCH',
            body: { publicada: true },
          })
        ).status,
      ).toBe(200);

      const relatorio = await json<{
        canais: Array<{ nome: string; precosAbaixoDaMeta: number }>;
      }>(await requisicao('/relatorios/precos-por-canal', { token: operador }));
      expect(
        relatorio.canais.find(({ nome }) => nome === 'Balcão'),
      ).toMatchObject({
        quantidadeReceitasComPreco: 2,
        precoMedio: '2.25',
        precosAbaixoDaMeta: 1,
      });
      expect(
        await json(await requisicao('/publico/salgados-demo/catalogo')),
      ).toMatchObject({
        produtos: expect.arrayContaining([{ nome, descricao, preco: '1.00' }]),
      });

      expect(
        (
          await requisicao(`${rotaIngrediente}/preco`, {
            token: admin,
            method: 'PATCH',
            body: { precoEmbalagem: '2.50' },
          })
        ).status,
      ).toBe(200);
      expect(
        await json(
          await requisicao(`${rotaIngrediente}/historico`, { token: operador }),
        ),
      ).toEqual([
        expect.objectContaining({ precoAnterior: '2', precoNovo: '2.5' }),
      ]);

      const semEquilibrio = `/calculo/receitas/${receita.id}/canais/${balcao.id}`;
      expect(
        await json(await requisicao(semEquilibrio, { token: operador })),
      ).toMatchObject({
        precoPraticado: '1.00',
        pontoEquilibrio: null,
        motivoSemEquilibrio: expect.any(String),
      });
      expect(
        (await requisicao(rotaIngrediente, { token: admin, method: 'DELETE' }))
          .status,
      ).toBe(409);
    } finally {
      if (rotaReceita)
        await requisicao(rotaReceita, { token: admin, method: 'DELETE' });
      await requisicao(rotaIngrediente, { token: admin, method: 'DELETE' });
    }
  }, 20_000);

  it('permite trocar a senha própria e invalida a sessão anterior', async () => {
    const email = `operador-${suffix}@salgados-demo.test`;
    const senha = randomBytes(18).toString('hex');
    const senhaNova = randomBytes(18).toString('hex');
    try {
      const cadastro = await json<{ perfil: string }>(
        await requisicao('/usuarios', {
          method: 'POST',
          token: admin,
          body: { nome: 'Operador de teste', email, senha },
        }),
        201,
      );
      expect(cadastro.perfil).toBe('OPERADOR');
      expect(JSON.stringify(cadastro)).not.toContain('senha');
      const tokenAnterior = await login(email, senha);
      expect(
        (
          await requisicao('/usuarios/me/senha', {
            method: 'PATCH',
            token: tokenAnterior,
            body: { senhaAtual: senha, senhaNova },
          })
        ).status,
      ).toBe(204);
      expect(
        (await requisicao('/usuarios/me', { token: tokenAnterior })).status,
      ).toBe(401);
      expect(
        (
          await requisicao('/auth/login', {
            method: 'POST',
            body: { email, senha },
          })
        ).status,
      ).toBe(401);
      const tokenNovo = await login(email, senhaNova);
      expect(
        (await requisicao('/usuarios/me', { token: tokenNovo })).status,
      ).toBe(200);
    } finally {
      await app
        ?.get(BancoPrisma)
        .client.usuario.deleteMany({ where: { email } });
    }
  }, 15_000);
});
