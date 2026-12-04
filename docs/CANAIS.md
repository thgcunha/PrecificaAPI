# Canais de venda e roteiro de demonstração

## Seletores atualizados

O componente [Select](../apps/web/src/components/ui/Select.tsx) usa Listbox e Combobox do Headless UI, com o mesmo visual e posicionamento para tela pequena. O Combobox filtra nomes sem exigir acentos. As opções têm altura mínima de 44 px. [Documentação do Headless UI](https://headlessui.com/react/combobox)

| Tela          | Campos substituídos                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ingredientes  | Unidade de compra                                                                                                                                            |
| Receitas      | Ingrediente pesquisável e unidade usada na ficha                                                                                                             |
| Precificação  | Receita pesquisável e canal de venda                                                                                                                         |
| Simulação     | Ingrediente pesquisável para simular                                                                                                                         |
| Configurações | Perfil de usuário e a antiga seleção de canal para editar. A nova gestão usa o componente também para tipo, modelo pronto, canal padrão e canal do catálogo. |

## Teste no computador e no celular

Use o ambiente local na [porta 5173](http://localhost:5173/login). Para reproduzir a demonstração com as novas taxas e custos, use um banco vazio e o seed com dados fictícios. O seed preserva fichas, preços, usuários e taxas que já existem.

1. Entre como **ADMIN**. Em banco novo, siga a troca obrigatória da senha inicial. Na Visão geral, confira o alerta de preços abaixo da meta e os indicadores de uso.
2. Abra **Receitas → Nova receita**. Digite parte do nome no seletor de ingrediente, escolha um resultado com as setas e Enter e confirme a unidade. Teste uma busca sem resultado e feche com Escape. Para exercitar custos zerados, salve uma receita de teste sem informar os custos do lote e abra a Precificação.
3. Vá a **Configurações → Canais de venda → Adicionar canal pronto**. Ative **99Food** e confira a referência editável de 7,7%, composta por 3,2% de pagamento e 4,5% de entrega. Confira o aviso de referência contratual. Crie também um canal personalizado, edite o nome e exclua-o enquanto estiver sem preços.
4. Em **Canal padrão**, escolha um canal ativo, salve e abra **Precificação**. Confira a seleção inicial. Ative **Keeta** com taxa zero para verificar o aviso em **Precificação** e **Relatórios**.
5. Em **Canal exibido no catálogo público**, escolha o 99Food. Salve um preço praticado nesse canal para uma receita publicada. Em uma janela sem sessão, abra [o catálogo de teste](http://localhost:5173/catalogo/salgados-demo) e confira que aparecem o produto e o preço público. Os custos e as margens ficam na área interna.
6. Desative o 99Food. Confira que ele sai da seleção de preços, da comparação e dos relatórios. Quando o canal desativado era o de catálogo, o catálogo volta a usar Balcão se ele estiver ativo. Os preços registrados no canal desativado continuam disponíveis quando o canal for reativado.
7. Entre como **OPERADOR**. Consulte ingredientes, receitas, precificação e relatórios. Confira a ausência dos controles administrativos e dos indicadores de uso.
8. Repita em **375 px**. Abra o menu, selecione opções dentro e fora dos diálogos e confira as tabelas. Tabelas largas têm rolagem dentro do painel.

Em banco novo, a ficha de 100 coxinhas guarda R$ 20,00 de embalagem, R$ 15,00 de energia e R$ 45,00 de mão de obra por lote. O iFood do seed pratica R$ 3,90, abaixo da meta de 20% nesse cenário. Todos esses valores são fictícios. Os casos fixos de R$ 3,45 e R$ 6,07 continuam isolados nas suítes do domínio.

## Capturas para o Anexo I

- **Computador** · login com campos vazios, Visão geral com alerta de margem, Configurações com canal pronto ativo e preferências, Precificação com lançamentos da ficha e Relatórios com a comparação dos canais.
- **Celular em 375 px** · menu aberto, pesquisa de ingrediente no seletor, alerta de custos zerados em Precificação e catálogo público com produto e preço.
- Use as contas fictícias do seed, campos de senha vazios e nenhuma informação pessoal nas capturas.

## Comandos de verificação

Na raiz, rode `npm run format:check`, `npm run lint`, `npm run build` e `npm run test:login --workspace "@precifica/web"`. O [guia de testes](LOGIN.md#comandos-de-teste) mostra como levantar o PostgreSQL descartável, aplicar as migrations, rodar o seed e executar `npm test`.

As duas migrations deste bloco atualizam o cadastro de canais e acrescentam os indicadores de uso. As preferências e as chaves de canal estão documentadas na [arquitetura](architecture.md#canais-e-preferencias). As regras para reproduzir os cálculos estão no [guia de migração para Python](PORTING_TO_PYTHON.md#canais-parametrizados).
