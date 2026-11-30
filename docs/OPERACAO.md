# Instalação, publicação e backup

## Entrega com Docker

Este modo executa React, NestJS e PostgreSQL no mesmo computador. O PostgreSQL e a API ficam na rede interna do Compose. O navegador acessa a interface e a API pelo Nginx, no mesmo endereço. O volume de entrega é separado do ambiente de desenvolvimento.

1. Abra o Docker Desktop. Na raiz do projeto, crie o arquivo local de implantação no PowerShell:

   ```powershell
   if (-not (Test-Path .env.entrega)) {
     $senhaBanco = node -e "process.stdout.write(require('node:crypto').randomBytes(24).toString('hex'))"
     $segredoJwt = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
     @("ENTREGA_POSTGRES_PASSWORD=$senhaBanco", "ENTREGA_JWT_SECRET=$segredoJwt") | Set-Content .env.entrega
     Remove-Variable senhaBanco,segredoJwt
   }
   docker compose --env-file .env.entrega -f compose.entrega.yml up -d --build --wait
   ```

   Acesse [http://localhost:8080](http://localhost:8080). O arquivo `.env.entrega` é ignorado pelo Git. Preserve o valor de `ENTREGA_POSTGRES_PASSWORD` depois que o volume for inicializado.

2. Para cadastrar o negócio e seu primeiro administrador, informe os dados reais somente no ambiente autorizado do parceiro. A senha provisória deve ser entregue por canal privado e trocada após o primeiro login.

   ```powershell
   $env:PROVISION_NOME = Read-Host "Nome do estabelecimento"
   $env:PROVISION_SLUG = Read-Host "Identificador do catalogo (exemplo donna-salgados)"
   $env:PROVISION_ADMIN_NOME = Read-Host "Nome do administrador"
   $env:PROVISION_ADMIN_EMAIL = Read-Host "E-mail do administrador"
   $senha = Read-Host "Senha provisoria com pelo menos 12 caracteres" -AsSecureString
   $env:PROVISION_ADMIN_PASSWORD = [Net.NetworkCredential]::new('', $senha).Password
   try {
     docker compose --env-file .env.entrega -f compose.entrega.yml run --rm --no-deps -e PROVISION_NOME -e PROVISION_SLUG -e PROVISION_ADMIN_NOME -e PROVISION_ADMIN_EMAIL -e PROVISION_ADMIN_PASSWORD api npm run db:provisionar --workspace @precifica/api
   } finally {
     Remove-Item Env:PROVISION_ADMIN_PASSWORD -ErrorAction SilentlyContinue
     Remove-Variable senha
   }
   ```

   Abra `http://localhost:8080/catalogo/<slug>` no computador da instalação. Para usar em uma rede autorizada, defina `ENTREGA_BIND` como o endereço IP do host nessa rede e ajuste `ENTREGA_ORIGEM` ao endereço utilizado. Para acesso pela internet, disponibilize HTTPS em uma infraestrutura autorizada.

Para atualizar, execute `git pull --ff-only` e repita o comando de inicialização. Para parar e manter os dados, use `docker compose --env-file .env.entrega -f compose.entrega.yml stop`.

## Publicação em Netlify, Render e Neon

O repositório contém a configuração de build, migração e roteamento. Aguarde a autorização de publicação antes de ativar o deploy no Netlify.

1. No **Neon**, crie um projeto PostgreSQL e guarde a conexão com pool e a conexão direta. Use um banco de demonstração separado se precisar executar o seed.
2. No **Render**, importe `render.yaml` como Blueprint. Defina `DATABASE_URL` com a conexão com pool, `DIRECT_DATABASE_URL` com a conexão direta e `WEB_ORIGIN` com a origem HTTPS do site Netlify, sem caminho ou barra final. O Blueprint gera `JWT_SECRET`. A migração roda ao fim do build para compatibilidade com o Web Service gratuito. Confirme `GET /health`.
3. No ambiente autorizado, aplique o acesso inicial com `npm run prisma:generate --workspace "@precifica/api"` e `npm run db:provisionar --workspace "@precifica/api"`. Defina `DIRECT_DATABASE_URL` e as variáveis `PROVISION_*` em uma sessão usada só para provisionamento, seguindo o passo anterior. O seed fictício é independente.
4. No **Netlify**, conecte o GitHub na branch `main`, mantenha a raiz como base e defina `VITE_API_URL=https://<serviço>.onrender.com` nas variáveis de build. O `netlify.toml` define o comando, a pasta publicada e o roteamento da SPA. A variável Vite é pública. Segredos do banco e JWT ficam no servidor.
5. Teste o login e o catálogo a partir do endereço público em computador e celular. Registre links, versão, data, retorno do parceiro e credenciais entregues por canal privado.

A API gratuita do Render pode demorar para responder após inatividade. O Neon também suspende a computação quando o banco está ocioso. Combine com o parceiro quem monitora o uso, guarda os backups e confere a disponibilidade após 30 dias.

[Monorepos no Netlify](https://docs.netlify.com/build/configure-builds/monorepos/) · [Blueprints do Render](https://render.com/docs/blueprint-spec) · [Conectar ao Neon](https://neon.com/docs/connect/connect-from-any-app)

## Fazer e restaurar um backup

No Windows, com o PostgreSQL da entrega em execução:

```powershell
./scripts/backup.ps1 -ComposeFile compose.entrega.yml -EnvFile .env.entrega
```

No ambiente de desenvolvimento, use `./scripts/backup.ps1` sem argumentos. Em Git Bash ou Linux, `sh scripts/backup.sh` usa o PostgreSQL local. Para o Neon, disponibilize um cliente `pg_dump` da mesma versão principal do servidor ou mais recente, defina a conexão direta em `BACKUP_DATABASE_URL` na sessão e execute `sh scripts/backup.sh`. O arquivo é gravado em `backups/`, ignorado pelo Git.

Restaure primeiro em um banco vazio, separado do ambiente em uso. Exemplo para o Docker:

```powershell
docker compose --env-file .env.entrega -f compose.entrega.yml exec -T postgres createdb -U precifica precifica_restauro
docker compose --env-file .env.entrega -f compose.entrega.yml cp "<arquivo>.dump" postgres:/tmp/precifica-restauro.dump
docker compose --env-file .env.entrega -f compose.entrega.yml exec -T postgres pg_restore -U precifica -d precifica_restauro --exit-on-error /tmp/precifica-restauro.dump
docker compose --env-file .env.entrega -f compose.entrega.yml exec -T postgres psql -U precifica -d precifica_restauro -c '\dt'
```

Confira tabelas e contagens esperadas. Guarde cópias com acesso restrito separado do computador de execução. Combine frequência e retenção com o parceiro. Faça uma cópia antes de alterações de versão.
