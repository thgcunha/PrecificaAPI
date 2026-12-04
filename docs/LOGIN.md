# Login e primeiro acesso

A tela de login está em `/login`. Contas novas cadastradas por um administrador, provisionadas pelo comando de produção ou criadas pelo seed começam com o campo `precisaTrocarSenha` ativo. A migration `20261202120000_senha_provisoria` atribui `false` às contas existentes, pois o cadastro anterior não guardava se a senha ainda era provisória. Rodar o seed outra vez preserva as contas, senhas e sinalizações já gravadas.

O login com senha provisória abre `/trocar-senha`. A API só permite a operação autenticada `PATCH /usuarios/me/senha` enquanto a conta estiver nessa condição. Os endpoints públicos continuam disponíveis. O mesmo formulário de troca é usado em **Configurações → Minha senha**. Ao salvar, a API troca o hash e libera a conta na mesma atualização. A sessão anterior perde a validade, e a pessoa entra novamente com a senha nova.

## Rodar localmente

No PowerShell, a partir da raiz, com o `.env` local configurado conforme o [README](../README.md):

```powershell
npm ci
docker compose up -d --wait postgres
npm run db:migrate --workspace "@precifica/api"
npm run db:seed --workspace "@precifica/api"
```

O seed é para demonstração. Para testar o primeiro acesso no banco que você já usa, entre como administrador e cadastre um usuário de teste em **Configurações → Usuários**, com e-mail fictício e senha provisória. Em um banco vazio com o seed, as contas `admin@salgados-demo.test` e `operador@salgados-demo.test` também exercitam esse fluxo. As senhas iniciais vêm das variáveis do seed.

Se os servidores estiverem parados, rode cada comando em um terminal na raiz do repositório:

```powershell
npm run dev:api
npm run dev:web
```

Abra [o login local](http://localhost:5173/login). O link **Ver catálogo de produtos** abre o catálogo de demonstração por padrão. Para apontar para outro estabelecimento, defina `VITE_CATALOGO_SLUG` com o slug público antes do build ou no arquivo local `apps/web/.env.local` em desenvolvimento. O [Aviso de Privacidade](../apps/web/src/pages/Privacidade.tsx) orienta a pessoa a falar com o administrador do estabelecimento pelo canal já usado para receber o acesso. [Orientação da ANPD sobre direitos do titular](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares)

## Comandos de teste

```powershell
npm run format:check
npm run lint
npm run build
npm exec --workspace "@precifica/web" -- playwright install chromium
npm run test:login --workspace "@precifica/web"
```

Se o Chrome já estiver instalado, você pode definir `CHROME_EXECUTABLE` com o caminho do executável antes de rodar os testes de login. Essa suíte usa API simulada para testar a interface, o relógio e os redirecionamentos sem gravar em um banco.

Os testes HTTP usam um PostgreSQL descartável com as migrations e o seed. Em outra sessão de PowerShell, na raiz do projeto:

```powershell
$projeto = 'precifica-login-' + [Guid]::NewGuid().ToString('N').Substring(0,8)
$env:POSTGRES_PORT = '15432'
$env:DATABASE_URL = 'postgresql://precifica:precifica_local@127.0.0.1:15432/precifica'
$env:DIRECT_DATABASE_URL = $env:DATABASE_URL
$env:DATABASE_TEST_URL = $env:DATABASE_URL
$env:SEED_ADMIN_PASSWORD = [Guid]::NewGuid().ToString('N')
$env:SEED_OPERADOR_PASSWORD = [Guid]::NewGuid().ToString('N')
try {
  docker compose -p $projeto --env-file .env.example up -d --wait postgres
  if ($LASTEXITCODE) { throw 'Falha ao iniciar o banco de teste.' }
  npm run db:migrate --workspace "@precifica/api"
  if ($LASTEXITCODE) { throw 'Falha nas migrations.' }
  npm run db:seed --workspace "@precifica/api"
  if ($LASTEXITCODE) { throw 'Falha no seed.' }
  npm test
  if ($LASTEXITCODE) { throw 'Falha nos testes.' }
} finally {
  docker compose -p $projeto --env-file .env.example down --volumes
}
```

## Critérios de aceite

| Cenário                    | Resultado esperado                                                                                                                                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conta liberada             | O login abre a Visão geral.                                                                                                                                                                                    |
| Conta com senha provisória | O login abre a troca de senha. Abrir diretamente `/ingredientes` volta à troca, e o token provisório recebe 403 nas rotas internas.                                                                            |
| Troca de senha             | Senha diferente da atual, com 12 caracteres ou mais e até 72 bytes. Depois de salvar, o token antigo recebe 401. Um novo login libera o app.                                                                   |
| Credenciais incorretas     | O formulário mostra **E-mail ou senha incorretos** acima do botão, anunciado como alerta.                                                                                                                      |
| Limite por IP              | Após oito tentativas na janela de 60 segundos, a API retorna 429 e mostra a mensagem de espera no próximo envio. [Limitação de requisições no NestJS](https://docs.nestjs.com/security/rate-limiting)          |
| Requisição demorada        | O botão fica desabilitado, apresenta spinner e **Entrando...**. Com cinco segundos de espera, aparece **O servidor está iniciando, aguarde um instante.**                                                      |
| Teclado                    | Ao abrir, foco no e-mail. Enter envia o formulário. O botão da senha tem nome acessível e o aviso aparece ao digitar com Caps Lock ativo.                                                                      |
| Layout                     | Em 375 px, formulário na largura disponível e foto oculta. Em desktop, foto WebP à esquerda com o texto alternativo solicitado. Os links para catálogo e privacidade funcionam sem sessão.                     |
| Contraste                  | Placeholder usa o token de texto secundário sobre branco. A combinação supera 4,5:1, o mínimo para texto normal. [WCAG 2.2 sobre contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |

## Arquivos no workspace

- [Login](../apps/web/src/pages/Login.tsx), [layout de acesso](../apps/web/src/components/LayoutAcesso.tsx), [estilos](../apps/web/src/styles.css) e [imagem WebP](../apps/web/public/cozinha-login.webp).
- [Rotas e proteção](../apps/web/src/App.tsx), [tela de troca obrigatória](../apps/web/src/pages/TrocaSenha.tsx) e [formulário de troca compartilhado](../apps/web/src/components/FormularioTrocaSenha.tsx).
- [Modelo Prisma](../apps/api/prisma/schema.prisma), [migration](../apps/api/prisma/migrations/20261202120000_senha_provisoria/migration.sql), [seed](../apps/api/prisma/seed.ts) e [provisionamento](../apps/api/prisma/provisionar.ts).
- [Autenticação e limite](../apps/api/src/modules/auth/auth.module.ts), [guarda de acesso](../apps/api/src/modules/auth/acesso.guard.ts), [repositório de usuários](../apps/api/src/modules/auth/usuarios.repository.ts) e [operação de troca](../apps/api/src/modules/usuarios/usuarios.module.ts).
- [Testes do formulário](../apps/web/test/login.spec.ts) e [integração HTTP](../apps/api/test/api.spec.ts).
