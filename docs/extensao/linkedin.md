# Rascunhos para LinkedIn

Os textos abaixo são independentes. Acrescente datas, links ou resultados somente quando confirmados. Use foto de pessoas apenas quando a autorização abranger divulgação pública.

## Fase 0 · Base do projeto

Comecei o PrecificaAPI, meu projeto de extensão em POO III. Organizei NestJS e React no mesmo repositório e configurei TypeScript estrito e GitHub Actions. A primeira versão já verificava se a API respondia e se o projeto compilava antes de incluir as regras de precificação.

## Fase 1 · Domínio

Ao calcular preços de salgados, frações de centavo aparecem antes de chegar ao valor final. Usei Decimal para manter a precisão durante o cálculo. No exemplo do iFood, R$ 6,060606… vira R$ 6,07 para atingir a margem desejada. O domínio ficou independente do NestJS e do Prisma para facilitar uma futura versão em Python.

## Fase 2 · Persistência

Modelei ingredientes, receitas, canais e preços por estabelecimento. Testei alterações simultâneas no preço de um ingrediente para verificar se o histórico guardava o valor anterior certo em cada operação. Também preparei dados fictícios de salgados e confeitaria para reproduzir a demonstração.

## Fase 3 · API e acesso

Conectei precificação e banco à API NestJS. Exercitei o mesmo fluxo como administrador, operador e visitante para conferir as permissões. O catálogo expõe preços de balcão, enquanto custos e margens são consultados após login.

## Fase 4 · Interface

Levei o fluxo para o React. A mesma receita pode ser consultada em canais diferentes e seu preço de balcão pode ser publicado no catálogo. Usei dados fictícios para conferir a interface no computador e no celular.

## Fase 5 · Operação e capacitação

Preparei uma versão com Docker e documentei o procedimento de backup e recuperação do banco. Também montei um exercício para orientar quem vende salgados a interpretar a ficha técnica, o preço sugerido e a margem real. [Complementar com oficina ou entrega somente depois de realizada.]

## Fase 6 · Relatório

Organizei os registros técnicos e os materiais da extensão para separar o que foi testado em demonstração do que foi validado na rotina do parceiro. O relatório acompanha objetivos, atividades, resultados, evidências e responsabilidades depois da entrega.

## Fase 7 · Melhorias

Acrescentei uma comparação dos preços de cada canal e uma simulação para testar mudanças na margem, nas taxas ou no preço de um ingrediente. Assim, quem vende consegue avaliar o efeito de uma alteração antes de aplicá-la na ficha técnica ou no canal.
