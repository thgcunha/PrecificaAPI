# Redesign do Precifica

## Resumo executivo

O Precifica agora usa um layout de trabalho mais compacto, com navegação recolhível, títulos proporcionais e ações próximas aos dados. A Visão geral e os Relatórios mostram margens por canal a partir dos preços cadastrados. A Precificação separa custos do lote, indicadores unitários e resultado por canal. O catálogo dá protagonismo ao estabelecimento e mostra apenas as informações que o contrato público disponibiliza.

Versão de referência capturada antes de alterar o front-end, a partir do commit `778938b`. As comparações usam a mesma conta de demonstração, o mesmo catálogo e o Chrome a 1440 × 900 e 390 × 844.

## Arquitetura auditada

| Área                  | Estrutura encontrada e preservada                                                                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Aplicação             | React 19, TypeScript estrito, Vite e React Router. As rotas ficam em `App.tsx`, com área autenticada em `Layout.tsx` e rotas públicas para login e catálogo.                                                                         |
| Componentes e estilos | Componentes próprios em `components/`, ícones Lucide e CSS nativo. A versão anterior usava poucos tokens, títulos com bastante peso e breakpoints de 760 e 490 px. A base tipográfica dependia das fontes disponíveis no computador. |
| Estado e formulários  | `useState`, `useConsulta` para leitura e cancelamento, `useAcao` para operações e validação nativa combinada com validação decimal e mensagens da API.                                                                               |
| API e sessão          | Cliente HTTP existente, autenticação JWT com sessão versionada em `sessionStorage`, redirecionamento ao expirar, permissões `ADMIN` e `OPERADOR` aplicadas na interface e na API.                                                    |
| Finanças e publicação | Cálculos, precisão, persistência e filtro do catálogo no NestJS com Prisma/PostgreSQL. O front-end continua a formatar os decimais recebidos como BRL e pt-BR.                                                                       |
| Testes de base        | Jest cobre domínio, persistência e integração HTTP. A verificação adicional de interface foi executada no Chrome com Playwright e axe-core em ambiente temporário.                                                                   |

## Design System

[Tokens](../../apps/web/src/tokens.css) · [Estilização e breakpoints](../../apps/web/src/styles.css) · [Componentes compartilhados](../../apps/web/src/components/ui.tsx)

| Grupo               | Decisão                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marca               | Terracota `#963B2D`, hover `#7E3024`, seleção suave `#F8E8DF`, acento `#E98255` e sidebar `#2B2020`.                                                                                              |
| Superfícies e texto | Fundo `#F7F6F3`, superfície `#FFFFFF`, secundária `#F3F0EC`, texto `#262120`, auxiliar `#706662`, borda `#E7E1DA` e contorno de controles `#96877F`.                                              |
| Feedback            | Sucesso `#237A4B`, alerta `#855407`, erro `#B42318` e informação `#2563A0`. Rótulos e ícones expressam o significado, com cor como reforço.                                                       |
| Tipografia          | Segoe UI com fallback de sistema. Títulos internos de 32 px em desktop e 28 px no celular, corpo de 14 px, labels de 13 px e números tabulares.                                                   |
| Estrutura           | Espaçamentos de 4 a 64 px, topo de 64 px, sidebar de 232 px, cards de 12 px e controles de 8 px. Sombra aplicada aos diálogos.                                                                    |
| Interação           | Foco visível, estados ativo, hover e desabilitado, botões com carregamento, alvos principais de 44 px e transições de 150 ms com movimento reduzido.                                              |
| Responsividade      | Breakpoints em 1250, 980, 760, 560 e 360 px. Drawer em tablet e celular, adaptação das tabelas operacionais, rolagem localizada nas comparações largas e grid do catálogo com uma a três colunas. |

O kit compartilhado inclui cabeçalhos de página e seção, métricas, busca, paginação, tabela, campos rotulados, campo de senha, mensagens e diálogo nativo. Botões usam variantes CSS primária, secundária, fantasma, de risco e de ícone. Os gráficos usam HTML e CSS, com rótulos e valores textuais. A escala contempla margens negativas, zero, a meta e ausência de preço.

## Melhorias por tela

| Tela           | Prioridade | Antes                                                                  | Alteração e benefício                                                                                                                                                  | Validação                                                                               |
| -------------- | ---------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Login          | P1         | Foto predominante e marca distante do formulário.                      | Foto editorial em 44% do desktop, marca junto do formulário, campos de 48 px e composição adaptada ao celular.                                                         | Ordem de Tab, validação nativa, exibição da senha e login válido.                       |
| Login com erro | P1         | Uma falha geral do ambiente podia produzir feedback pouco útil.        | Mensagens distintas para credenciais, rede, tentativa em excesso e falha inesperada. Os dois campos se associam ao erro de credenciais sem indicar se o e-mail existe. | Credenciais inválidas, campos vazios e rede indisponível simulada em navegador.         |
| Visão geral    | P1         | Três contagens e um banner fotográfico.                                | Quatro contagens, margens por canal com referência de meta, itens a revisar, menor margem exibida e atalhos operacionais.                                              | Contagens de demonstração, gráficos, navegação rápida e resposta à falha do relatório.  |
| Ingredientes   | P1         | Ações pequenas, busca sem limpeza explícita e tabela larga no celular. | Busca com contagem e limpeza, situações vazias distintas, números alinhados, Histórico destacado e linhas adaptadas a cartões no celular.                              | Pesquisa, paginação, histórico e cadastro em banco descartável.                         |
| Receitas       | P1         | Tabela larga e detalhe da ficha concentrado na edição.                 | Ficha técnica em modo de consulta, identificação textual de rascunho ou publicação e acesso direto à precificação.                                                     | Busca, registro, ficha, mudança de status e permissões.                                 |
| Precificação   | P1         | Preço praticado diluído em uma faixa de dados.                         | Quatro indicadores principais, composição de custos por lote, ponto de equilíbrio explicado e comparação com taxas, lucro e margem.                                    | Valores confrontados com a API, simulação sem gravação e publicação do preço praticado. |
| Relatórios     | P1         | Comparação dependente de uma tabela.                                   | Gráfico horizontal com meta, destaque da maior margem média e tabela analítica com contagem e situação.                                                                | Gráfico e tabela confrontados com a mesma resposta da API.                              |
| Configurações  | P2         | Formulários estendidos e senha sem confirmação.                        | Navegação por seção, segurança em painel próprio, visibilidade de senha, confirmação e retorno contextual ao login.                                                    | Taxas, mensagem de confirmação e autenticação após troca em conta descartável.          |
| Catálogo       | P1         | Foto genérica repetida em telas internas e pouca hierarquia comercial. | Identidade do estabelecimento, capa em cores sólidas, grid de produtos e preço destacado. A marca se mantém discreta no rodapé.                                        | Catálogo em celular, preço público de balcão e acesso à área interna.                   |

## Alterações técnicas

- O front-end ganhou `tokens.css`, `components/Rentabilidade.tsx`, `lib/feedback.ts` e `public/cozinha-login.webp`.
- As alterações cobrem `components/Layout.tsx`, `components/ui.tsx`, `components/Cenarios.tsx`, as oito páginas em `pages/` e `styles.css`.
- A imagem de login foi gerada no modo integrado do ImageGen e codificada em WebP com aproximadamente 143 kB. O catálogo usa a identidade textual existente, pois o contrato público não fornece fotos. [Prompt da imagem](#imagem-do-login)
- As dependências e contratos existentes foram mantidos. Axe-core foi utilizado em uma pasta temporária, fora do `package.json` e do lockfile do projeto.

## Comparação visual

As capturas completas podem ser abertas individualmente. Os estados financeiros usam os dados de demonstração do banco local, sem informação privada ou senha visível.

| Tela ou estado        | Desktop 1440 × 900                                                                                                            | Celular 390 × 844                                                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Login                 | [Antes](evidencias/antes/desktop/00-login.png) · [Depois](evidencias/depois/desktop/00-login.png)                             | [Antes](evidencias/antes/mobile/00-login.png) · [Depois](evidencias/depois/mobile/00-login.png)                             |
| Login com erro        | [Antes](evidencias/antes/desktop/00b-login-erro.png) · [Depois](evidencias/depois/desktop/00b-login-erro.png)                 | [Antes](evidencias/antes/mobile/00b-login-erro.png) · [Depois](evidencias/depois/mobile/00b-login-erro.png)                 |
| Visão geral           | [Antes](evidencias/antes/desktop/01-visao-geral.png) · [Depois](evidencias/depois/desktop/01-visao-geral.png)                 | [Antes](evidencias/antes/mobile/01-visao-geral.png) · [Depois](evidencias/depois/mobile/01-visao-geral.png)                 |
| Ingredientes          | [Antes](evidencias/antes/desktop/02-ingredientes.png) · [Depois](evidencias/depois/desktop/02-ingredientes.png)               | [Antes](evidencias/antes/mobile/02-ingredientes.png) · [Depois](evidencias/depois/mobile/02-ingredientes.png)               |
| Histórico de preços   | [Antes](evidencias/antes/desktop/02b-historico.png) · [Depois](evidencias/depois/desktop/02b-historico.png)                   | [Antes](evidencias/antes/mobile/02b-historico.png) · [Depois](evidencias/depois/mobile/02b-historico.png)                   |
| Receitas              | [Antes](evidencias/antes/desktop/03-receitas.png) · [Depois](evidencias/depois/desktop/03-receitas.png)                       | [Antes](evidencias/antes/mobile/03-receitas.png) · [Depois](evidencias/depois/mobile/03-receitas.png)                       |
| Formulário de receita | [Antes](evidencias/antes/desktop/03b-formulario-receita.png) · [Depois](evidencias/depois/desktop/03b-formulario-receita.png) | [Antes](evidencias/antes/mobile/03b-formulario-receita.png) · [Depois](evidencias/depois/mobile/03b-formulario-receita.png) |
| Precificação          | [Antes](evidencias/antes/desktop/04-precificacao.png) · [Depois](evidencias/depois/desktop/04-precificacao.png)               | [Antes](evidencias/antes/mobile/04-precificacao.png) · [Depois](evidencias/depois/mobile/04-precificacao.png)               |
| Comparação de canais  | [Antes](evidencias/antes/desktop/04b-comparacao.png) · [Depois](evidencias/depois/desktop/04b-comparacao.png)                 | [Antes](evidencias/antes/mobile/04b-comparacao.png) · [Depois](evidencias/depois/mobile/04b-comparacao.png)                 |
| Simulação             | [Antes](evidencias/antes/desktop/04c-simulacao.png) · [Depois](evidencias/depois/desktop/04c-simulacao.png)                   | [Antes](evidencias/antes/mobile/04c-simulacao.png) · [Depois](evidencias/depois/mobile/04c-simulacao.png)                   |
| Relatórios            | [Antes](evidencias/antes/desktop/05-relatorios.png) · [Depois](evidencias/depois/desktop/05-relatorios.png)                   | [Antes](evidencias/antes/mobile/05-relatorios.png) · [Depois](evidencias/depois/mobile/05-relatorios.png)                   |
| Configurações         | [Antes](evidencias/antes/desktop/06-configuracoes.png) · [Depois](evidencias/depois/desktop/06-configuracoes.png)             | [Antes](evidencias/antes/mobile/06-configuracoes.png) · [Depois](evidencias/depois/mobile/06-configuracoes.png)             |
| Catálogo público      | [Antes](evidencias/antes/desktop/07-catalogo.png) · [Depois](evidencias/depois/desktop/07-catalogo.png)                       | [Antes](evidencias/antes/mobile/07-catalogo.png) · [Depois](evidencias/depois/mobile/07-catalogo.png)                       |

As novas superfícies têm capturas do [drawer em celular](evidencias/depois/mobile/01b-drawer.png) · [ficha técnica em desktop](evidencias/depois/desktop/03c-ficha-tecnica.png) · [ficha técnica em celular](evidencias/depois/mobile/03c-ficha-tecnica.png).

A confirmação da troca de senha foi registrada em [desktop](evidencias/depois/desktop/06b-senha-alterada.png) · [celular](evidencias/depois/mobile/06b-senha-alterada.png). Capturada após trocar a senha de uma conta descartável.

As pranchas de comparação estão disponíveis para [desktop](evidencias/comparacao-desktop.jpg) · [celular](evidencias/comparacao-mobile.jpg).

A inspeção visual corrigiu a exibição simultânea dos controles de navegação no desktop e reforçou a distinção das ações por linha. As listas em celular ganharam uma estrutura própria, enquanto as tabelas analíticas mantêm rolagem dentro do painel.

## Verificação técnica e de acessibilidade

| Verificação                      | Resultado                                                                                                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Formato, lint, typecheck e build | `npm run format:check`, `npm run lint` e `npm run build`. O build executa `tsc --noEmit` nos dois workspaces.                                                                                                                                                                                                            |
| Suítes existentes                | 79 testes passaram em 8 suítes com PostgreSQL descartável.                                                                                                                                                                                                                                                               |
| Regressão da interface           | Login e logout, carregamento e falhas, CRUD, pesquisa e paginação, ficha, publicação no catálogo, comparação, simulação, relatório, canal, operador e alteração de senha passaram no Chrome com PostgreSQL descartável. Estados vazios foram exercitados com respostas controladas exclusivamente no navegador de teste. |
| Responsividade                   | 80 combinações de rota e tamanho no Chrome, entre 320 e 1920 px, sem rolagem horizontal global.                                                                                                                                                                                                                          |
| Axe-core 4.14.1                  | 24 estados auditados, incluindo login com erro, drawer, navegação recolhida e diálogos. Nenhuma violação A/AA detectada nos estados verificados.                                                                                                                                                                         |
| Verificação por teclado          | Tab no login, botão de senha, link para pular navegação, foco inicial, bloqueio da rolagem de fundo, Escape e retorno ao acionador.                                                                                                                                                                                      |
| Rótulos                          | Na regressão, identifiquei que o rótulo implícito dos selects podia trazer o texto das opções. Os campos agora usam associação explícita por ID.                                                                                                                                                                         |
| Contratos e dados                | Gravações de teste foram direcionadas a um PostgreSQL separado. Registros do banco local usados nas capturas foram somente consultados.                                                                                                                                                                                  |

A matriz incluiu 1920 × 1080, 1440 × 900, 1366 × 768, 1280 × 800, 1024 × 768, 768 × 1024, 430 × 932, 390 × 844, 360 × 800 e 320 × 800.

A auditoria cobre os estados listados no Chrome. Ainda não houve sessão com leitor de tela dedicado, ampliação nativa em todos os navegadores ou validação em smartphones físicos. Os resultados automatizados e de teclado compõem a evidência disponível para WCAG 2.2 AA. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Padrão de diálogos do W3C](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

## Dependências de produto

- Séries históricas de vendas, faturamento, lucro realizado e filtros de período precisam de dados que o contrato atual não fornece.
- Imagens, logotipo e informações comerciais por estabelecimento precisariam de campos públicos e gestão de mídia. O mesmo vale para pedidos e pagamentos.
- Recuperação de senha e login social precisam de novos fluxos de autenticação e autorização própria.
- Uma taxa agregada ou classificação ao redor de diferenças menores que duas casas na margem exigiria um indicador calculado pela API. A interface compara os percentuais recebidos e usa as contagens oficiais do relatório para preços abaixo da meta.

## Imagem do login

O modo integrado do ImageGen gerou a imagem final, salva como [cozinha-login.webp](../../apps/web/public/cozinha-login.webp).

> Use case: photorealistic-natural. Vertical editorial photograph for the left side of a Brazilian food-business software login. Overhead but slightly angled view of a small, real artisan bakery prep table: a dark walnut worktop lightly dusted with flour, a pale glazed bowl with eggs, metal kitchen scale with ceramic flour bowl, neat portions of pale dough, linen and a few rosemary leaves, small terracotta ramekin in the background. Frame a credible ongoing food preparation workflow, with artisan / savory bakery cues, no one specific finished product. Composition worthy of a serious lifestyle magazine: gentle late-afternoon window light from top left, warm neutral biscuit, chocolate and muted terracotta tones, natural imperfections and realistic textures, depth to the lower-right, considered negative space but no blank or solid-color area. Portrait 2:3; keep the entire main composition in the middle 70% so vertical cropping on wide desktop is fine. No people, hands, identifiable branding, legible lettering, watermark, signage, screenshot, graphic overlays or collage.
