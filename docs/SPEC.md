# Requisitos do PrecificaAPI

## Problema e público

A Donna Salgados, em Aparecida de Goiânia, é o parceiro indicado para o projeto individual de POO III. A aplicação ajuda quem produz salgados a incorporar ingredientes, rendimento, despesas, impostos, taxas e margem no preço de balcão ou por canal de venda. O consumidor tem acesso ao catálogo de balcão.

A aprovação acadêmica e o alinhamento inicial com o parceiro foram informados pelo estudante. Registre data, participantes, decisões, retorno das versões e evidências quando forem confirmados.

## Histórias e aceite

| História                                                           | Critério observado para aceitar                                                                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Como administrador, quero configurar o negócio                     | A configuração guarda despesas fixas, faturamento, impostos, margem e taxas dos canais. O operador pode consultar preços calculados a partir delas.                                         |
| Como administrador, quero cadastrar ingredientes e corrigir preços | É possível pesquisar, paginar, incluir, editar e consultar o histórico com o valor anterior e o novo. A exclusão preserva vínculos existentes ao recusar ingredientes usados em receitas.   |
| Como administrador, quero montar uma ficha técnica                 | Posso informar insumos, unidades, quantidades, fatores, rendimento, perda e custos do lote. Quantidade zero, unidade incompatível e duplicidade de insumo são rejeitadas.                   |
| Como administrador ou operador, quero precificar por canal         | A tela mostra custo unitário e preço sugerido. Com preço praticado, também mostra lucro, margem e ponto de equilíbrio, com aviso se a contribuição for insuficiente.                        |
| Como administrador, quero registrar um preço efetivo               | O preço praticado fica vinculado à receita e ao canal. O preço sugerido permanece um resultado de cálculo.                                                                                  |
| Como administrador ou operador, quero avaliar as margens           | O relatório mostra preços cadastrados, preço médio, margem média e quantos valores ficam abaixo da meta por canal.                                                                          |
| Como visitante, quero consultar os preços de balcão                | O catálogo abre sem conta. Só aparecem receitas marcadas como públicas que tenham preço praticado no balcão.                                                                                |
| Como dono, quero administrar os acessos                            | O administrador cadastra usuários. O operador consulta a área interna. Cada pessoa pode trocar a própria senha. A API rejeita escrita por operador e acesso cruzado entre estabelecimentos. |

## Regras de cálculo e de escopo

- As unidades suportadas são g, kg, ml, l e un. Só são convertidas dentro da mesma dimensão.
- O cálculo usa decimais. As taxas incidem sobre o preço de venda, e a soma no preço sugerido deve ser menor que 100%.
- O preço sugerido arredonda para cima ao centavo. Custos intermediários preservam a precisão.
- Os canais são Balcão, Maquininha, iFood e WhatsApp. As taxas são configuráveis pelo administrador.
- A comparação exibe os preços sugeridos, os praticados e as margens reais em cada canal da receita.
- A simulação permite ajustar a margem desejada, as taxas do canal e o preço da embalagem de um ingrediente da receita sem alterar os cadastros.
- O catálogo é de consulta, sem pedido, pagamento ou inscrição. Os dados de receitas e margens ficam na área interna.

## Verificação

- Custo de R$ 2,00 e 42% de taxas, despesas e margem resultam em **R$ 3,45**.
- Com mais 25% no iFood, o resultado é **R$ 6,07**.
- A receita ilustrativa de 100 coxinhas usa **R$ 68,34** em ingredientes.
- O fluxo de demonstração inclui os dois perfis e a visualização do catálogo em desktop e celular.
