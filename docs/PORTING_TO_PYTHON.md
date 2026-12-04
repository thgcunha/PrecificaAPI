# Portar o domínio para Python

As regras de cálculo estão em `apps/api/src/domain/`. Os serviços recebem entradas tipadas e retornam valores decimais. A futura API FastAPI pode chamar essas mesmas operações depois de validar os campos na camada HTTP. Os exemplos de teste em `apps/api/test/domain/` servem de referência para pytest.

## Representação e precisão

- Use `decimal.Decimal` e crie os valores a partir de texto. Os serviços TypeScript aceitam texto decimal com ponto ou uma instância de `Decimal`. A versão Python pode validar texto no formato `-?[0-9]+(?:\.[0-9]+)?` com `re.fullmatch`. Valide também que o decimal é finito. Para campos JSON e para a integração com a persistência, trabalhe com texto decimal ou converta a partir do tipo decimal do driver.
- Use `decimal.localcontext()` com `prec = 40` e `rounding = ROUND_HALF_UP` nas operações. O TypeScript usa um clone de decimal.js com essa precisão de 40 dígitos significativos. Em ambos os casos, mantenha a configuração do cálculo independente do restante da aplicação.
- Internamente, preserve os resultados intermediários com essa precisão. Arredonde o preço sugerido final para cima ao centavo, com `ROUND_CEILING` e quantum `Decimal("0.01")`. Na exibição de custos e lucros, use duas casas e `ROUND_HALF_UP`. Formate o preço sugerido já arredondado com duas casas.
- Percentuais entram e saem em pontos percentuais. Por exemplo, `"15"` representa 15%. Divida por 100 para multiplicar uma taxa monetária. Cada percentual configurado fica no intervalo de 0% inclusive até 100% exclusivo. As somas de percentuais aplicáveis à venda também precisam ficar abaixo de 100%.
- Separe a precisão de trabalho da escala das colunas `NUMERIC` do PostgreSQL. A integração futura do Prisma ou SQLAlchemy deve preservar as casas necessárias nos dados de entrada. Serialize decimais da API em strings.

## Regras dos serviços

| TypeScript                                            | Regra para a implementação Python                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `converterUnidade`                                    | Tabela com três dimensões. Massa usa g e kg, volume usa ml e l, contagem usa un. Multiplique pelo fator de origem e divida pelo fator de destino. Admita zero na conversão e rejeite valores negativos e dimensões diferentes.                                                                                                                                        |
| `CustoIngredienteService`                             | Converta a quantidade usada para a unidade da embalagem. Quantidades usadas e de compra são positivas. Multiplique preço da embalagem, quantidade convertida e fator de correção antes de dividir pela quantidade da embalagem. O fator representa a quantidade bruta por unidade aproveitada, tem mínimo 1 e padrão 1.                                               |
| `CustoReceitaService`                                 | Some os ingredientes e os custos de embalagem, energia e mão de obra do lote. Use `rendimento_teorico * (1 - perda / 100)` antes de dividir o custo total. O rendimento teórico deve ser positivo e o rendimento estimado pode ser fracionário. Se o rendimento já é a contagem aproveitável, informe perda zero. Custos extras e perda assumem zero quando omitidos. |
| `CanalDeVenda`                                        | Use `abc.ABC` e `@abstractmethod`. Uma factory por categoria recebe comissão, taxa de pagamento e taxa de entrega como strings decimais.                                                                                                                                                                                                                              |
| `PrecificacaoService.calcularPrecoSugerido`           | Divida o custo direto por `1 - percentual_total / 100`. O total reúne despesas fixas, impostos, taxas e margem desejada. Arredonde o preço para cima como descrito acima.                                                                                                                                                                                             |
| `PrecificacaoService.calcularMargemReal`              | Use preço praticado positivo. Subtraia dele o custo direto e o valor dos encargos calculados sobre a venda. Os encargos incluem despesas fixas, impostos e taxas. A margem é `lucro_unitario / preco_praticado * 100`. Lucro e margem podem ser negativos. A meta de lucro é usada apenas no preço sugerido.                                                          |
| `PrecificacaoService.calcularPercentualDespesasFixas` | Divida despesas fixas do mês por faturamento positivo do mesmo período, real ou estimado, e multiplique por 100. O indicador pode ser maior que 100% se as despesas superarem o faturamento. A regra do preço rejeita esse percentual como entrada.                                                                                                                   |
| `PontoEquilibrioService`                              | A contribuição unitária é o preço praticado menos custo direto e menos impostos e taxas incidentes sobre o preço. Divida a soma das despesas fixas mensais e da mensalidade opcional do canal pela contribuição positiva e use `to_integral_value(rounding=ROUND_CEILING)`. Se a contribuição for zero ou negativa, lance erro de domínio.                            |

Para transportar as interfaces, use dataclasses ou tipos equivalentes na camada de domínio. Converta os modelos Pydantic e registros SQLAlchemy nas fronteiras. Em Python, derive as exceções de uma classe base e registre os handlers correspondentes no FastAPI.

## Casos de paridade

- Custo direto de R$ 2,00, despesas fixas de 15%, imposto de 4%, maquininha de 3% e meta de 20% geram preço sugerido de **R$ 3,45**.
- A mesma composição com mais 25% de iFood soma 67%. A divisão dá `6.060606…` e o preço sugerido fica em **R$ 6,07**.
- A receita de 100 coxinhas do teste soma `68.344444…` em ingredientes e `0.683444…` por unidade. Os valores exibidos são **R$ 68,34** e **R$ 0,68**.
- Com preço de R$ 5,00, custo direto de R$ 2,00 e 32% de taxas variáveis, a contribuição é R$ 1,40. Despesas fixas de R$ 100,00 requerem **72 unidades por mês**.
- Reaplique os testes de soma de percentuais, unidade incompatível e rendimento zero, com as exceções correspondentes.

## Canais parametrizados

Modele as categorias `PRESENCIAL`, `MARKETPLACE`, `CARDAPIO_DIGITAL`, `ENTREGA_PROPRIA` e `PERSONALIZADO` com um enum e uma tabela de classes. O identificador de modelo pronto é independente do tipo. As três taxas são parcelas percentuais sobre o preço de venda.

Use `Decimal` nas três taxas e na mensalidade. Valide cada percentual, depois some comissão, pagamento e entrega e rejeite totais a partir de 100%. Na precificação, some também despesas fixas proporcionais, impostos e margem desejada conforme o serviço. Preserve os mesmos casos de paridade. Para o ponto de equilíbrio, os valores fixos incluem a mensalidade, mas ela não altera o percentual de despesas fixas usado no preço sugerido.

Na persistência, filtre canais inativos dos relatórios e da seleção de preço. Guarde o canal inicial e o canal público separadamente, com vínculo ao estabelecimento. O catálogo retorna somente o nome comercial, a descrição e o preço praticado para o canal escolhido.
