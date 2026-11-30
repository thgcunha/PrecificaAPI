# Wireframe das telas

Este registro descreve o fluxo da versão implementada. A apresentação formal do protótipo foi retirada do cronograma a pedido do estudante, após o alinhamento informado com o parceiro.

```mermaid
flowchart LR
  Login --> Painel[Visão geral]
  Painel --> Ingredientes
  Painel --> Receitas
  Painel --> Precificacao[Precificação]
  Painel --> Relatorios[Relatórios]
  Painel --> Configuracoes[Configurações]
  Receitas --> Precificacao
  Painel --> Catalogo[Catálogo público]
  Visitante --> Catalogo
```

| Tela             | Organização                                                              | Ação que deve ser encontrada                      |
| ---------------- | ------------------------------------------------------------------------ | ------------------------------------------------- |
| Login            | Marca, e-mail, senha e botão Entrar.                                     | Entrar e receber mensagens de erro quando houver. |
| Visão geral      | Menu lateral, indicadores e atalho de precificação.                      | Ver quantos insumos e fichas estão cadastrados.   |
| Ingredientes     | Busca, tabela, ações por linha e paginação.                              | Cadastrar, trocar o preço e abrir o histórico.    |
| Receitas         | Busca, fichas técnicas, formulário de itens e status do catálogo.        | Montar uma receita e abrir seu cálculo.           |
| Precificação     | Seletores de receita e canal. Cartões de custo, preço sugerido e margem. | Consultar resultados e salvar o preço praticado.  |
| Relatórios       | Tabela de preços e margens por canal.                                    | Identificar preços abaixo da meta.                |
| Configurações    | Dados do negócio, parâmetros dos custos, canais, usuários e senha.       | Ajustar parâmetros ou trocar a própria senha.     |
| Catálogo público | Nome do estabelecimento, lista de produtos e preços.                     | Conferir o preço de balcão em desktop ou celular. |

No celular, o menu interno abre por um botão. Tabelas com muitas colunas permitem rolagem horizontal dentro do painel. As ações de alteração aparecem para administradores. Veja as [capturas de demonstração](evidencias/).
