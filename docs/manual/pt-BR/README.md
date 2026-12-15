---
slug: readme
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# Hey Listen — manual do usuário

O “Hey Listen” mede um som e registra o que você aprende ao lado dele. Este manual acompanha o aplicativo que você pode abrir hoje, com uma tarefa por capítulo.

## Comece com a pergunta

| Você quer… | Leia |
| --- | --- |
| Instale o Hey Listen ou compile-o a partir do código-fonte | [000](000_install.md) |
| Veja uma análise completa, do início ao fim | [012](012_tutorial.md) |
| Descubra onde algo acontece em uma gravação | [001](001_shell.md), depois [003](003_timeline.md) |
| Descubra como soa um momento através dos números | [005](005_analyzers.md) |
| Limpar ou isolar parte do sinal | [004](004_graphs.md) |
| Mantenha a decisão que você tomou, juntamente com as provas que a sustentam | [006](006_annotations.md) |
| Comparar uma gravação com outra | [007](007_compare.md) |
| Controle a janela e trabalhe sem o mouse | [008](008_preview.md) |
| Salve o projeto ou transfira os dados para outro lugar | [009](009_projects.md) |
| Importe um arquivo de áudio ou crie um | [002](002_sources.md) |
| Deixe que um agente faça a análise inicial | a camada *Com um agente* em qualquer capítulo, então [a referência ao agente](audio-analysis/SKILL.md) |
| Relate um bug, sugira um recurso ou envie um patch | [013](013_contributing.md) |

## Como cada capítulo é estruturado em camadas

Leia a introdução uma vez; depois, vá direto para a seção que você precisa. A seção do meio recebeu esse nome devido à tarefa que realiza, e não por se tratar de uma etapa fixa.

| Camada | O que isso oferece a você |
| --- | --- |
| **Resumindo** | A questão que este capítulo responde, em poucas frases. |
| **A tarefa** (nome do capítulo) | As etapas necessárias para concluir a tarefa, na ordem em que devem ser realizadas. |
| **Avançado — opções e teclas** | Todos os controles nessa área e apenas os atalhos que pertencem a ela. |
| **Com um agente** | As ferramentas do Protocolo de Contexto de Modelo (MCP) que realizam a mesma função. |
| **Na linha de comando** | O comando `hey-listen-cli` para um lote, um script ou CI. |

O agente é um colaborador externo opcional, não algo dentro do aplicativo que saiba a resposta. O uso manual da janela e da CLI é completo por si só. Quando há um modelo envolvido — os analisadores psicoacústicos —, o manual indica isso e explica de que fatores o número depende.

## Capítulos

| Capítulo | Respostas |
| --- | --- |
| [000 — Instalar e compilar a partir do código-fonte](000_install.md) | Onde baixar o aplicativo e como criá-lo por conta própria |
| [001 — Navegue pela janela](001_shell.md) | O que cada região contém e como as guias se comportam |
| [002 — Abrir, gravar ou sintetizar uma fonte](002_sources.md) | De onde vem o áudio e onde ele é armazenado |
| [003 — Enquadrar a questão na linha do tempo](003_timeline.md) | O que é a janela de análise; zoom, canais, alinhamento |
| [004 — Moldar o som](004_graphs.md) | Filtro, sintetizador, subsistemas e intercâmbio DOT |
| [005 — Medir o conteúdo da janela](005_analyzers.md) | Qual ferramenta responde a qual pergunta e como interpretá-la |
| [006 — Guarde o que encontrar](006_annotations.md) | Anotações: a nota, os valores fixos, o rastro |
| [007 — Comparar dois projetos](007_compare.md) | A/B e Δ, alinhamento e quando um delta não é confiável |
| [008 — Ouvir e dirigir usando o teclado](008_preview.md) | Transporte, velocidade, atalhos e reconfiguração de teclas |
| [009 — Manter, desfazer e excluir os dados](009_projects.md) | O arquivo `.heyl`, desfazer, exportação para JSON/CSV/PNG/áudio |
| [010 — Alterar a aparência, atualizar, ler o log](010_appearance_and_log.md) | Temas, atualizações, instalação via CLI, log do aplicativo |
| [011 — Quando algo dá errado](011_errors.md) | Quando ocorre uma falha e como se recuperar |
| [012 — Realizar uma análise completa, do início ao fim](012_tutorial.md) | Os capítulos, nessa ordem: uma gravação, uma pergunta, uma revisão |
| [013 — Contribua com ideias, sugestões e código](013_contributing.md) | Issues, pull requests e como trabalhar com um agente |

O 012 é um capítulo de conclusão, não uma nova seção: ele apresenta uma análise única, desde “o que é esse som” até “aqui está o arquivo”, e remete ao capítulo ao qual cada etapa pertence.

## Um projeto para acompanhar

Os capítulos que explicam o funcionamento da janela também estão disponíveis como um guia em vídeo narrado: cada um é reproduzido em sincronia com o aplicativo em execução, com legendas, atalhos de teclado e o cursor real. A gravação é feita a partir do próprio aplicativo, portanto não há deslocamento em relação ao conteúdo escrito. Há também um vídeo mais longo, [Faça uma análise, do início ao fim](012_tutorial.md), que apresenta os capítulos em ordem; ele também vem com transcrição, para que você possa acompanhá-lo sem som.

Os exemplos são retirados de uma gravação: um prelúdio de Grieg com um loop de 31 segundos definido como janela de análise, além das anotações que explicam por que esse loop foi escolhido. Ao abrir esse projeto e acompanhar um capítulo, os números em uma imagem correspondem aos da seguinte. O capítulo de comparação inclui um segundo projeto, mais curto, para que haja algo com que comparar.

## O mesmo trabalho, para um agente

Um agente aciona o mesmo mecanismo por meio do Protocolo de Contexto de Modelo (MCP) ou da CLI em lote. A referência para essa interface consta neste manual, de modo que os dois nunca entram em conflito:

| Página | Capas |
| --- | --- |
| [Operando o mecanismo de análise](audio-analysis/SKILL.md) | Qual superfície usar e o fluxo de trabalho que ambos compartilham |
| [Servidor MCP](audio-analysis/mcp.md) | Ferramentas, guias, janelas, projetos, anotações, exportação |
| [CLI em lote](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analisadores](audio-analysis/analyzers.md) | Para que serve cada ferramenta e em que situações ela não é a mais adequada |
| [Gráficos de filtros e sintetizadores](audio-analysis/graphs.md) | Catálogo de nós, DOT, subsistemas, design de som |

Cada capítulo a seguir termina com uma ou duas chamadas que realizam a tarefa, de modo que a camada de agente nunca fica longe do ponto em que você aprendeu a tarefa.
