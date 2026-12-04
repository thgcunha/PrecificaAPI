# PrecificaAPI

Aplicação web de precificação de salgados para a Donna Salgados, em Aparecida de Goiânia. Projeto individual de extensão de POO III da UNIFAN.

[Repositório no GitHub](https://github.com/thgcunha/PrecificaAPI)

A API disponibiliza autenticação, cadastros, precificação, relatórios e catálogo público. A área interna e o catálogo público rodam no React.

## Estrutura

- `apps/api` contém a API NestJS e o teste de integração com Jest.
- `apps/web` contém o front-end React com Vite.
- `docs` reúne a documentação técnica e de extensão.
- `.github/workflows/ci.yml` verifica formatação, lint, build e testes em pushes e pull requests para `main`.

O npm gerencia os dois workspaces a partir da raiz. Ambos herdam `strict: true` de `tsconfig.base.json`.

## Rodar no Windows

Use Node.js 24 LTS com o npm incluído. Para abrir o Swagger e testar a API com dados de demonstração, siga [Testar a API no Swagger](#testar-a-api-no-swagger).

Para visualizar a página React, execute `npm run dev:web` em outro terminal na raiz do projeto e abra `http://localhost:5173`. Entre com os usuários de demonstração do seed ou consulte o catálogo em `/catalogo/salgados-demo`.

## PostgreSQL local

Com o Docker Desktop iniciado, prepare o `.env` com os valores de exemplo locais. Se o arquivo já existir, preserve a sua configuração.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --wait postgres
docker compose ps postgres
```

O banco fica disponível em `127.0.0.1:5432` e usa um volume persistente. Se o Windows recusar o uso da porta 5432, defina `POSTGRES_PORT=5433` no `.env` e repita `docker compose up -d --wait postgres`. Nesse caso, conecte pelo endereço `127.0.0.1:5433`. Para parar o banco e preservar o volume, rode `docker compose stop postgres`.

## Testar a API no Swagger

### 1. Preparar o ambiente pela primeira vez

Abra o Docker Desktop e espere o motor iniciar. No PowerShell, na raiz do repositório, instale as dependências e prepare o arquivo de configuração local:

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
foreach ($chave in 'JWT_SECRET', 'SEED_ADMIN_PASSWORD', 'SEED_OPERADOR_PASSWORD') {
  if (-not (Select-String -Path .env -Pattern "^\s*${chave}\s*=\s*[^#\s]" -Quiet)) {
    $valor = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
    Add-Content -LiteralPath .env -Value "`n$chave=$valor"
  }
}
Remove-Variable valor -ErrorAction SilentlyContinue
```

O `.env` fica na raiz e o Git o ignora. As três chaves ficam salvas para reutilizar ao reiniciar. Se você já criou usuários com o seed, mantenha as senhas atribuídas na primeira execução.

### 2. Subir o banco, carregar o seed e iniciar a API

```powershell
docker compose up -d --wait postgres
npm run db:migrate --workspace "@precifica/api"
npm run prisma:generate --workspace "@precifica/api"
npm run db:seed --workspace "@precifica/api"
npm run dev:api
```

Mantenha esse terminal aberto enquanto testa. Em um próximo teste, use `docker compose up -d --wait postgres` e `npm run dev:api` para retomar o mesmo banco.

### 3. Testar no navegador

1. Abra [o catálogo de demonstração](http://localhost:3000/publico/salgados-demo/catalogo). A resposta deve mostrar a **Coxinha de frango** por **R$ 3,50**.
2. Em [Swagger](http://localhost:3000/docs), abra **POST /auth/login**, clique em **Try it out** e informe `admin@salgados-demo.test`. Na chave `senha`, cole o **valor de `SEED_ADMIN_PASSWORD`** do seu `.env` local.
3. Clique em **Execute**. Espere HTTP `200`, copie o campo `accessToken` sem aspas e cole-o no botão **Authorize** no topo do Swagger.
4. Valide `GET /ingredientes` ou `GET /receitas`. Para testar a precificação, use os IDs de `GET /receitas` e `GET /canais` na rota `GET /calculo/receitas/{receitaId}/canais/{canalId}`.

A rota `/health` retorna `{"status":"ok"}`. O OpenAPI está em `/docs-json`. O JWT Bearer expira em uma hora, e mudar a própria senha invalida tokens anteriores. Em produção, configure `JWT_SECRET` e `WEB_ORIGIN`. O Swagger fica disponível se `SWAGGER_ENABLED=true`.

| Área             | Rotas principais                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Autenticação     | `POST /auth/login`                                                                                                                                                                               |
| Usuários         | `GET /usuarios/me`, `PATCH /usuarios/me/senha`, `GET /usuarios`, `POST /usuarios`                                                                                                                |
| Estabelecimento  | `GET /estabelecimentos/atual`, `PATCH /estabelecimentos/atual`, `PUT /estabelecimentos/atual/configuracao`                                                                                       |
| Ingredientes     | `GET /ingredientes`, `POST /ingredientes`, `GET /ingredientes/{id}`, `PUT /ingredientes/{id}`, `DELETE /ingredientes/{id}`, `PATCH /ingredientes/{id}/preco`, `GET /ingredientes/{id}/historico` |
| Receitas         | `GET /receitas`, `POST /receitas`, `GET /receitas/{id}`, `PUT /receitas/{id}`, `PATCH /receitas/{id}/publicacao`, `DELETE /receitas/{id}`                                                        |
| Canais           | `GET /canais`, `POST /canais`, `PUT /canais/{id}`, `GET /canais/modelos` e `PATCH /canais/preferencias`                                                                                          |
| Cálculo          | `GET /calculo/receitas/{receitaId}/canais/{canalId}`, `POST` no mesmo caminho com `/simulacao` e `PUT` com `/preco-praticado`                                                                    |
| Relatórios       | `GET /relatorios/precos-por-canal`                                                                                                                                                               |
| Catálogo público | `GET /publico/{slug}/catalogo`                                                                                                                                                                   |

O perfil `ADMIN` gerencia o cadastro e os preços. O perfil `OPERADOR` consulta ingredientes, receitas, cálculo e relatórios e pode trocar a própria senha. O estabelecimento vem da sessão nas rotas protegidas. No catálogo, apenas receitas publicadas com preço registrado no canal público aparecem. Balcão ativo é a opção padrão. O catálogo é somente de consulta.

Envie dinheiro, quantidades e percentuais como strings decimais, como `"3.50"` e `"15"`. A API retorna `400` para payloads inválidos, `401` para sessão inválida, `403` para falta de permissão, `404` para recursos ausentes, `409` para conflitos e `422` para regras de domínio.

## Verificações

```powershell
npm run format:check
npm run lint
npm run build
npm test
```

Para rodar a API compilada após o build, use `npm run start --workspace "@precifica/api"`. Para servir o build web localmente, use `npm run preview --workspace "@precifica/web"`.

## Persistência com Prisma

Use [o procedimento de demonstração](#testar-a-api-no-swagger) para aplicar a migration e rodar o seed. O Prisma lê o `.env` da raiz e usa `POSTGRES_PORT`, inclusive o valor `5433` quando configurado.

Para verificar o schema e o estado das migrations:

```powershell
npm run prisma:validate --workspace "@precifica/api"
npm exec --workspace "@precifica/api" -- prisma migrate status
```

O seed cria dois estabelecimentos fictícios e usuários `ADMIN` e `OPERADOR`. As senhas são armazenadas em hash bcrypt. O seed preserva os registros existentes, inclusive as senhas já cadastradas.

Para rodar a suíte de persistência, defina `DATABASE_TEST_URL` na sessão com a URL de um PostgreSQL descartável que já tenha recebido a migration e o seed. A suíte efetua gravações de teste e valida as chaves, a concorrência e o relatório.

```powershell
npm test --workspace "@precifica/api" -- --runTestsByPath test/persistencia.spec.ts
```

Com `DATABASE_TEST_URL` e as senhas do seed, também são executados os testes HTTP. O GitHub Actions prepara seu próprio banco descartável para rodar todas as suítes. Veja os diagramas em [Arquitetura e persistência](docs/architecture.md).

## Publicação prevista

O plano de publicação usa Netlify para o React, Render para a API NestJS e Neon para o PostgreSQL. A [versão Docker da entrega](docs/OPERACAO.md#entrega-com-docker) reúne os três componentes e inclui instruções de backup e restauração com `pg_dump`.

## Domínio de precificação

A Fase 1 adiciona os cálculos puros em `apps/api/src/domain/` e os testes unitários em `apps/api/test/domain/`. O domínio usa decimal.js. Os custos preservam a precisão durante o cálculo e o preço sugerido é arredondado para cima ao centavo. Com custo direto de R$ 2,00 e percentuais somando 67%, o preço sugerido no iFood é R$ 6,07.

Para verificar a cobertura específica do domínio:

```powershell
npm test --workspace "@precifica/api" -- --testPathPatterns=domain --coverage --collectCoverageFrom="src/domain/**/*.ts"
```

Consulte o [guia de migração para Python](docs/PORTING_TO_PYTHON.md) para os contratos de entrada e as regras de cálculo.

## Operação e extensão

- [Instalação Docker, publicação e backup](docs/OPERACAO.md)
- [Login, primeiro acesso e roteiro de testes](docs/LOGIN.md)
- [Canais de venda e demonstração](docs/CANAIS.md)
- [Requisitos do projeto](docs/SPEC.md)
- [Manual, oficina, termos, relatório e evidências](docs/extensao/README.md)
