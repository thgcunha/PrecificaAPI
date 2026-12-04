# Arquitetura e persistência

O núcleo de cálculo está em `apps/api/src/domain/`. O Prisma fica na infraestrutura. Os repositórios recebem o cliente por construtor, consultam o PostgreSQL e devolvem contratos que o domínio pode consumir sem importar o Prisma. Os módulos NestJS ligam esses contratos aos serviços e controladores HTTP. Um pipe Zod valida entradas, e um filtro converte exceções de domínio e de persistência em respostas HTTP.

## Diagrama de classes

```mermaid
classDiagram
  class CanalDeVenda {
    <<abstract>>
    +calcularTaxas() TaxasCanal
  }
  class Repository~T~ {
    <<interface>>
    +buscarPorId(estabelecimentoId, id)
    +listar(estabelecimentoId, paginacao) PaginatedResponse~T~
  }
  class RepositorioIngredientes {
    <<interface>>
    +atualizarPreco(estabelecimentoId, id, preco)
  }
  class RepositorioRelatorios {
    <<interface>>
    +agruparPrecosPorCanal(estabelecimentoId)
  }
  class PrecificacaoService {
    +calcularPrecoSugerido(entrada)
    +calcularMargemReal(entrada)
    +calcularPercentualDespesasFixas(despesas, faturamento)
  }
  class CustoReceitaService {
    +calcular(entrada)
  }
  class CustoIngredienteService {
    +calcular(item)
  }
  class PontoEquilibrioService {
    +calcular(entrada)
  }
  CanalDeVenda <|-- CanalParametrizado
  CanalParametrizado <|-- CanalPresencial
  CanalParametrizado <|-- CanalMarketplace
  CanalParametrizado <|-- CanalCardapioDigital
  CanalParametrizado <|-- CanalEntregaPropria
  CanalParametrizado <|-- CanalPersonalizado
  CanalDeVenda <.. PrecificacaoService
  CanalDeVenda <.. PontoEquilibrioService
  CustoIngredienteService <-- CustoReceitaService
  Repository~T~ <|-- RepositorioIngredientes
  Repository~T~ <|.. ReceitasPrismaRepository
  RepositorioIngredientes <|.. IngredientesPrismaRepository
  RepositorioRelatorios <|.. RelatoriosPrismaRepository
```

## Diagrama do banco

```mermaid
erDiagram
  ESTABELECIMENTO ||--o{ USUARIO : possui
  ESTABELECIMENTO ||--o| CONFIGURACAO_CUSTO : configura
  ESTABELECIMENTO ||--o{ INGREDIENTE : cadastra
  ESTABELECIMENTO ||--o{ RECEITA : cadastra
  ESTABELECIMENTO ||--o{ CANAL_VENDA : configura
  ESTABELECIMENTO ||--o{ REGISTRO_PRECO_SALVO : registra
  INGREDIENTE ||--o{ HISTORICO_PRECO_INGREDIENTE : registra
  RECEITA ||--o{ ITEM_RECEITA : contem
  INGREDIENTE ||--o{ ITEM_RECEITA : compoe
  RECEITA ||--o{ PRECO_PRATICADO : tem
  CANAL_VENDA ||--o{ PRECO_PRATICADO : aplica

  ESTABELECIMENTO {
    uuid id PK
    string slug UK
    string nome
    uuid canalPadraoId FK
    uuid canalCatalogoId FK
  }
  USUARIO {
    uuid id PK
    uuid estabelecimentoId FK
    string email UK
    string senhaHash
    string perfil
    boolean precisaTrocarSenha
    datetime ultimoAcessoEm
  }
  CONFIGURACAO_CUSTO {
    uuid estabelecimentoId PK, FK
    decimal despesasFixasMensais
    decimal faturamentoMensal
    decimal percentualImpostos
    decimal percentualMargemAlvo
  }
  INGREDIENTE {
    uuid id PK
    uuid estabelecimentoId FK
    decimal precoEmbalagem
    decimal quantidadeEmbalagem
    string unidadeEmbalagem
    datetime atualizadoEm
  }
  HISTORICO_PRECO_INGREDIENTE {
    uuid id PK
    uuid ingredienteId FK
    decimal precoAnterior
    decimal precoNovo
    datetime registradoEm
  }
  RECEITA {
    uuid id PK
    uuid estabelecimentoId FK
    decimal rendimentoTeorico
    decimal percentualPerda
    boolean publicada
  }
  ITEM_RECEITA {
    uuid receitaId PK, FK
    uuid ingredienteId PK, FK
    uuid estabelecimentoId FK
    decimal quantidadeUsada
    decimal fatorCorrecao
  }
  CANAL_VENDA {
    uuid id PK
    uuid estabelecimentoId FK
    string tipo
    string modelo
    decimal comissao
    decimal taxaPagamento
    decimal taxaEntrega
    decimal mensalidade
    boolean ativo
    int ordem
  }
  REGISTRO_PRECO_SALVO {
    bigint id PK
    uuid estabelecimentoId FK
    datetime registradoEm
  }
  PRECO_PRATICADO {
    uuid receitaId PK, FK
    uuid canalVendaId PK, FK
    uuid estabelecimentoId FK
    decimal valor
    datetime atualizadoEm
  }
```

### Decisões de persistência

- `ItemReceita` implementa Receita N:N Ingrediente. `PrecoPraticado` implementa Receita N:N CanalVenda, com um preço atual por combinação. As chaves estrangeiras compostas incluem o estabelecimento e bloqueiam vínculos entre estabelecimentos.
- Custos, quantidades e fatores usam `NUMERIC(18,6)`. Percentuais usam `NUMERIC(8,6)`. O preço praticado usa `NUMERIC(18,2)`. Os repositórios convertem os valores a strings decimais na fronteira. Os cálculos usam a precisão do domínio.
- O histórico de ingredientes armazena o preço anterior, o novo e a data da alteração. A transação bloqueia a linha antes de ler o preço anterior. Repetir o mesmo preço retorna o registro sem acrescentar histórico.
- O resumo de preços usa `groupBy` para contar receitas com preço e calcular o preço médio por canal. Canais sem preço retornam contagem zero e média nula. O relatório HTTP calcula a margem real com os custos atuais da receita e conta os preços abaixo da margem-alvo.
- A aplicação usa `DATABASE_URL` quando configurada. O Prisma CLI usa `DIRECT_DATABASE_URL` se ela estiver presente. No desenvolvimento, ambos podem usar as configurações `POSTGRES_*` do Docker. A conexão do Neon será configurada na publicação.
- As restrições SQL `CHECK` estão na migration. O schema Prisma mantém tipos, chaves e relacionamentos. Ao mudar uma coluna protegida, revise também a restrição na migration correspondente.

## Canais e preferências

A factory `canalParaDominio` instancia uma das cinco categorias de `CanalDeVenda`. Todas recebem comissão, taxa de pagamento e taxa de entrega. O código de modelo identifica um canal pronto por estabelecimento, e o tipo representa a categoria. Canais personalizados podem compartilhar categoria sem disputar o identificador do modelo.

As migrations preservam IDs e vínculos anteriores. A tarifa do WhatsApp migra para pagamento, a tarifa do iFood migra para comissão e a taxa de maquininha permanece como pagamento. A mensalidade opcional é somada às despesas fixas apenas na estimativa de ponto de equilíbrio.

O `GET /canais` retorna os ativos. O `GET /canais?todos=true` também retorna os inativos. Administradores podem criar com `POST /canais`, editar com `PUT /canais/{id}` e alterar a disponibilidade com `PATCH /canais/{id}/ativo`. `GET /canais/modelos` lista os modelos e `POST /canais/modelos` ativa um modelo sem substituir taxas cadastradas. `PATCH /canais/preferencias` grava o canal padrão e o do catálogo.

Chaves estrangeiras compostas vinculam as preferências ao mesmo estabelecimento. Gravações de preferências, preço e alterações de disponibilidade usam o bloqueio da linha do estabelecimento. Desativar limpa as preferências que apontavam para o canal e mantém os preços. Canais com preços praticados devem ser desativados para preservar esses registros. A agregação dos relatórios filtra inativos, e o catálogo consulta apenas o canal público configurado ou Balcão ativo quando a preferência está vazia.

Cada gravação de preço feita pela API cria um evento na mesma transação. O seed prepara preços de demonstração sem gerar eventos de uso. O endpoint de indicadores exige perfil administrador e agrupa o mês civil em America/Sao_Paulo. O último acesso representa o login mais recente do estabelecimento. Ingredientes anteriores à migration podem aparecer como **Sem registro** até que passem por uma atualização.
