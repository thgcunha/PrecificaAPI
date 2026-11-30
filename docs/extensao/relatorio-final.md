# Relatório de Atividade de Extensão

Rascunho organizado pelos campos do guia de preenchimento da proposta. Transfira para o modelo oficial da coordenação. Campos entre colchetes dependem de registro real.

## Identificação, áreas e caracterização

| Campo                             | Preenchimento                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| Projeto                           | Web para a Comunidade · PrecificaAPI                                                         |
| Instituição, curso e disciplina   | UNIFAN · Engenharia de Software · POO III, 5º período                                        |
| Responsável pela disciplina       | Prof. Daniel Corrêa da Silva                                                                 |
| Estudante                         | Thiago Gonçalves Cunha                                                                       |
| Áreas de conhecimento e temáticas | Ciências Exatas e da Terra, Engenharia/Tecnologia · Tecnologia e produção, Comunicação       |
| Caracterização                    | Projeto de extensão com componente de prestação de serviço                                   |
| Período de realização             | 23/11/2026 a 04/12/2026                                                                      |
| Carga horária                     | [preencher conforme a coordenação]                                                           |
| Organização e local               | Donna Salgados, Aparecida de Goiânia – GO. [Inserir os locais reais de encontro e execução.] |

## Objetivo(s) e Justificativa(s)

Desenvolver e entregar uma aplicação que ajude um pequeno negócio de salgados a calcular preços de venda com base em fichas técnicas, rendimento, despesas fixas, impostos, taxas e margem desejada. O catálogo público divulga os preços praticados no balcão. O trabalho aplica classes, serviços, persistência relacional e desenvolvimento web a um problema real de gestão.

A precificação feita apenas por estimativa pode deixar de incorporar despesas e taxas. O PrecificaAPI torna esses componentes visíveis, permite registrar o preço escolhido e calcula o efeito dele na margem. A participação do parceiro ajuda a conferir quais informações fazem sentido na rotina e como apresentar o preço ao público.

## Síntese das atividades desenvolvidas

| Atividade                                  | Registro e data                                                                                                                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aprovação do projeto e alinhamento inicial | Aprovação acadêmica e alinhamento informados pelo estudante. [Inserir datas reais, contato de referência e aceite.]                                                              |
| Levantamento, requisitos e protótipo       | Registro de requisitos e wireframe elaborados. [Inserir levantamento real e confirmação do parceiro.]                                                                            |
| Base, domínio e banco                      | Monorepo, testes de cálculo, schema com nove modelos, migration, seed fictício, transação e consulta agregada. [Inserir datas e links dos commits.]                              |
| API, interface e testes                    | Login, perfis, CRUD de insumos e receitas, preço por canal, relatório e catálogo público. Verificação técnica com dados fictícios em desktop e celular. [Inserir data e versão.] |
| Ciclo 1 e retorno                          | [Data da URL disponibilizada, tarefa executada pelo parceiro, retorno e ajustes.]                                                                                                |
| Ciclo 2 e retorno                          | [Data da URL disponibilizada, tarefa executada pelo parceiro, retorno e ajustes.]                                                                                                |
| Publicação e entrega                       | [Preencher endereço, data, forma de entrega e confirmação de acesso.]                                                                                                            |
| Manual e oficina                           | Material preparado. [Preencher data, atividade prática concluída, presença e retorno de satisfação.]                                                                             |
| Seminário e encerramento                   | [Preencher data real e referência dos materiais.]                                                                                                                                |

## Aspectos positivos

Nos testes de demonstração, o caso com custo direto de R$ 2,00 produziu preço sugerido de R$ 3,45 com taxa de maquininha. Com a taxa adicional do iFood, a sugestão foi R$ 6,07 ao arredondar para cima. O catálogo de demonstração exibiu a Coxinha de frango por R$ 3,50. Os testes de acesso confirmaram que a função de operador permite consulta e que o catálogo separa as informações públicas dos dados de gestão.

**Complemento do parceiro:** [registrar o que funcionou na prática e citar evidência real].

## Dificuldades encontradas

A porta 5432 estava indisponível no Windows. O desenvolvimento passou a usar a porta 5433 e o procedimento foi documentado. A preparação do ambiente local também passou a explicar o que a migration cria, o que o seed preenche e onde guardar as credenciais. [Acrescentar dificuldades reais de agenda, uso, hospedagem e correções acordadas.]

## Resultados e indicadores

| Campo do guia                        | Resultado                                                                                                                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nº de atendimentos                   | [contar visitas, validações e oficina conforme os registros]                                                                                                                                                |
| Nº de estudantes por curso           | 1 estudante de Engenharia de Software                                                                                                                                                                       |
| Nº de participantes externos         | [contar as pessoas do parceiro que participaram das entrevistas, avaliações ou oficina]                                                                                                                     |
| Nº de docentes e técnicos            | 1 professor responsável. [Acrescentar técnicos que efetivamente apoiaram.]                                                                                                                                  |
| Nº de parcerias e especificação      | 1 parceiro previsto, Donna Salgados, pequeno empreendimento local. [Anexar aceite e confirmar no registro.]                                                                                                 |
| Nº de organizações atendidas         | [quantidade confirmada pela evidência do atendimento]                                                                                                                                                       |
| Nº de pessoas capacitadas            | [total real da lista de presença]                                                                                                                                                                           |
| Aplicações publicadas                | [quantidade, endereço e data de publicação real]                                                                                                                                                            |
| Aplicações em uso após 30 dias       | [pendente até o acompanhamento do uso. Registrar data e meio de confirmação.]                                                                                                                               |
| Cadastros ou inscrições pelo público | Campo não aplicável ao catálogo de consulta.                                                                                                                                                                |
| Informações e resultados relevantes  | [URL da aplicação], [data de entrega], [responsável pela manutenção]. Veja o [repositório](https://github.com/thgcunha/PrecificaAPI), o [manual](manual-usuario.md) e o [guia de operação](../OPERACAO.md). |

O plano de manutenção prevê um responsável por acessos, revisão de custos e backup periódico. [Preencher responsável, periodicidade, data da próxima conferência e destino dos backups.]

## Anexo I · Fotos e capturas

- [Visão geral no computador](evidencias/desktop-visao-geral.png), [precificação](evidencias/desktop-precificacao.png) e [catálogo no celular](evidencias/mobile-catalogo.png) com dados fictícios.
- [Anexar fotos autorizadas de visitas e oficina, se houver. Guardar as autorizações com acesso restrito.]

## Anexo II · Assinaturas

[Anexar lista assinada pelo estudante conforme o modelo da coordenação. Os campos de parecer e assinaturas finais ficam para o responsável e a coordenação.]

## Checklist final

- [ ] Conferir resultados com registros de encontros e listas de presença.
- [ ] Anexar aceite e autorizações das pessoas que aparecem em fotos.
- [ ] Anexar a lista de assinaturas do estudante.
- [ ] Conferir endereço da aplicação, manual e link do repositório.
- [ ] Confirmar entrega do acesso de administrador e troca da senha provisória.
- [ ] Revisar o relatório com o professor antes do envio à coordenação.
- [ ] Registrar o acompanhamento de uso após 30 dias quando vencer o prazo.

## Roteiro do seminário

1. Em 1 minuto, explique a precificação praticada e o impacto das taxas sobre a venda.
2. Em 2 minutos, mostre a ficha técnica, compare os preços por canal e indique onde o relatório aponta margens abaixo da meta.
3. Em 1 minuto, abra o catálogo em uma sessão pública e mostre o que o visitante consegue consultar.
4. Em 1 minuto, descreva a relação com o parceiro, atividades realizadas, limitações reais e as próximas verificações.
