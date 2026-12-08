---
name: design-pro
description: Cria, redesenha, implementa e critica interfaces digitais com direção artística e UX. Use para telas novas, redesigns, refinamento visual, identidade de interface, componentes, responsividade, revisão estética ou de UX e reconstrução de design systems.
metadata:
  version: "2.0"
---

# Design Pro 2.0

Transforme a intenção do produto em uma interface com identidade própria, fluxo legível e implementação verificável. Trabalhe com conteúdo, dados, estados e restrições reais do produto.

## Determine o escopo pelo resultado pedido

| Intenção | Resultado e leitura inicial |
|---|---|
| Interface do zero | Defina a tarefa central, a linguagem visual e os estados. Execute o processo completo. |
| Redesign completo | Reavalie arquitetura visual, agrupamento, composição e componentes. Execute o processo completo com três conceitos. |
| Refinamento visual | Localize o problema e faça a menor intervenção coerente com a identidade. Leia [composição](references/visual-composition.md). |
| Identidade visual | Defina conceito, sistema expressivo e aplicações representativas. Leia [direção artística](references/art-direction.md), [tipografia](references/typography.md) e [cor](references/color-theory.md). |
| Revisão de UX | Execute as tarefas e diagnostique fricção, compreensão e recuperação. Leia [psicologia de UX](references/ux-psychology.md) e [crítica](references/visual-critique.md). |
| Implementação de componente | Defina contrato, variantes, estados e comportamento na composição existente. Leia [engenharia](references/frontend-engineering.md). |
| Correção responsiva | Identifique o ponto de falha e preserve leitura, ordem e ações. Leia [adaptação](references/responsive-design.md). |
| Revisão estética | Compare a intenção com o efeito observado e priorize correções. Leia [crítica](references/visual-critique.md) e [diagnóstico de genericidade](references/anti-ai-design.md). |
| Reconstrução de design system | Mapeie consumo, fundações e migração. Leia [sistemas](references/design-systems.md) e aplique o processo completo se o trabalho incluir um redesign significativo. |

Pedidos de revisão terminam em achados priorizados. Faça alterações quando o pedido incluir implementação. Diante de insatisfação recorrente, confronte o feedback com o conceito, formule outra hipótese de composição e compare propostas antes de ajustar detalhes novamente.

## Processo para interfaces completas e redesigns significativos

1. **Entendimento.** Identifique segmento, público, contexto de uso, tarefa principal, objetivo do produto, identidade, expectativas estéticas e necessidades operacionais. Investigue os dados, permissões e estados que mudam a próxima ação. Explicite premissas que afetam o resultado.
2. **Diagnóstico.** Inspecione a interface existente com conteúdo representativo. Registre problemas concretos de hierarquia, contraste, composição, densidade, proporção, personalidade, usabilidade e acabamento. Se partir do zero, diagnostique conteúdo, restrições, riscos e padrões do segmento.
3. **Direção artística.** Antes do código, defina conceito, personalidade, cores, tipografia, geometria, ritmo, densidade, superfícies, iconografia, comportamento e assinatura da marca. Consulte [direção artística](references/art-direction.md) e [composição](references/visual-composition.md).
4. **Exploração.** Em redesign significativo, elabore pelo menos três conceitos distintos. Diferencie ponto focal, estrutura, densidade, personalidade e tratamento visual. Teste todos com o mesmo conteúdo e compare adequação à marca, legibilidade da tarefa, adaptação e viabilidade. Escolha e registre o motivo. Quando o usuário pedir aprovação prévia, apresente as alternativas e aguarde a decisão antes de implementar.
5. **Implementação.** Leia [engenharia](references/frontend-engineering.md), [acessibilidade](references/accessibility.md) e [segurança](references/security.md). Preserve funcionalidades, regras de negócio, permissões e contratos. Reutilize componentes quando comportamentos e composição servirem à nova direção. Altere a estrutura visual quando o conceito exigir.
6. **Inspeção visual.** Abra a rota real no navegador. Use screenshots quando disponíveis. Verifique desktop, notebook, tablet e celular conforme [adaptação](references/responsive-design.md). Execute a tarefa principal e os estados relevantes com teclado, toque ou ponteiro conforme o contexto. Use build, lint e testes como evidências de engenharia. Registre o que ficou sem verificação quando a renderização estiver indisponível.
7. **Crítica independente da implementação.** Reavalie como diretor de arte responsável pela aprovação comercial. Compare a renderização com a direção escolhida e com a interface anterior, quando existir, usando conteúdo, tamanho e estado equivalentes. Aplique [crítica](references/visual-critique.md) e investigue [genericidade](references/anti-ai-design.md).
8. **Refinamento.** Corrija os achados prioritários e repita a inspeção. Se o redesign ainda mantiver a lógica visual que motivou o pedido, volte à direção artística e experimente outra composição. Encerre com decisões, evidências e pendências reais.

Para intervenções pequenas, comprima o processo em entender, executar e verificar a mudança no contexto da tela.

## Consulte conforme a decisão

- Agrupamento, saliência e percepção de estados. [Psicologia visual](references/visual-psychology.md)
- Escolha de estrutura para um segmento, incluindo filas, tabelas, comércio ou jornadas editoriais. [Padrões de produto](references/design-patterns.md)
- Escolha de escala, leitura longa, números ou linguagem tipográfica. [Tipografia](references/typography.md)
- Construção de paleta, uso expressivo ou contraste entre estados. [Cor](references/color-theory.md)
- Fluxos com abandono, erros, decisões de alto impacto ou etapas interdependentes. [Psicologia de UX](references/ux-psychology.md)
- Tokens compartilhados, variantes, temas ou adoção em várias telas. [Design systems](references/design-systems.md)
- Métricas, gráficos, agregações e comparação analítica. [Visualização de dados](references/data-visualization.md)
- Feedback de interação, transições, continuidade ou movimento reduzido. [Microinterações](references/microinteractions.md)

Leia as referências ligadas às decisões em aberto. No Windows PowerShell, use `Get-Content -Encoding UTF8` para ler os guias. Use somente arquivos e ferramentas autorizados. Aprovação visual depende também de funcionamento, acessibilidade e segurança. Problemas críticos em qualquer um desses aspectos impedem aprovação.

