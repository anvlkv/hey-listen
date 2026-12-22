---
slug: readme
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# Hey Listen — manual do usuário

Hey Listen mede um som e mantém o que você aprende junto com ele. Este manual acompanha o aplicativo que você pode abrir hoje, com uma tarefa por capítulo.

## Comece com a pergunta

| Você deseja… | Leia |
| --- | --- |
| Instale o Hey Listen ou compile-o a partir do código-fonte | [000](000_install.md) |
| Veja uma análise completa, do início ao fim | [012](012_tutorial.md) |
| Divida as faixas com um filtro de múltiplas saídas e represente-as em um gráfico | [015](015_advanced_analysis.md) |
| Descubra onde algo ocorre em uma gravação | [001](001_shell.md), depois [003](003_timeline.md) |
| Saiba como soa um momento através dos números | [005](005_analyzers.md) |
| Limpe ou isole parte do sinal | [004](004_graphs.md) |
| Componha analisadores, código e gráficos em um único gráfico | [014](014_analysis-graphs.md) |
| Mantenha a decisão que tomou, juntamente com suas evidências | [006](006_annotations.md) |
| Compare uma gravação com outra | [007](007_compare.md) |
| Ouça a janela e trabalhe sem o mouse | [008](008_preview.md) |
| Salve o projeto ou transfira os dados para outro local | [009](009_projects.md) |
| Incorpore o áudio ou crie-o | [002](002_sources.md) |
| Deixe que um agente faça a primeira revisão | [o agente integrado](016_agent.md), a seção *Com um agente* em qualquer capítulo e, em seguida, [a referência do agente](audio-analysis/SKILL.md) |
| Relate um bug, sugira um recurso ou envie um patch | [013](013_contributing.md) |

## Como cada capítulo está organizado

Leia o início uma vez; depois, vá diretamente para a seção de que precisar. A seção do meio recebe o nome da tarefa que realiza, não de uma etapa fixa.

| Camada | O que isso lhe proporciona |
| --- | --- |
| **Em resumo** | A pergunta que o capítulo responde, em poucas frases. |
| **A tarefa** (com o nome do capítulo) | As etapas necessárias para concluir a tarefa, na ordem em que devem ser realizadas. |
| **Avançado — opções e teclas** | Todos os controles nessa área e apenas os atalhos que pertencem a ela. |
| **Com um agente** | O agente integrado e as ferramentas do Model Context Protocol (MCP) que realizam o mesmo trabalho. |
| **A partir da linha de comando** | O comando `hey-listen-cli` para um lote, um script ou CI. |

O agente é opcional: um cliente MCP externo pode controlar o aplicativo, ou o **agente integrado** pode conversar com você na janela dentro de um espaço de trabalho de sua escolha ([016](016_agent.md)). O uso manual da janela e da CLI é completo por si só. Quando um modelo está envolvido — os analisadores psicoacústicos —, o manual indica isso e explica de que o número depende.

## Capítulos

| Capítulo | Respostas |
| --- | --- |
| [000 — Instale e compile a partir do código-fonte](000_install.md) | Onde obter o aplicativo e como compilá-lo por conta própria |
| [001 — Navegue pela janela](001_shell.md) | O que cada região contém e como as abas se comportam |
| [002 — Abrir, gravar ou sintetizar uma fonte](002_sources.md) | De onde vem o áudio e onde ele é armazenado |
| [003 — Enquadrar a questão na Linha do Tempo](003_timeline.md) | O que é a janela de análise; zoom, canais, ajuste |
| [004 — Modele o som](004_graphs.md) | Filtro, Synth, subsistemas e intercâmbio DOT |
| [005 — Meça o que a janela contém](005_analyzers.md) | Qual ferramenta responde a qual pergunta e como interpretá-la |
| [006 — Guarde o que você descobrir](006_annotations.md) | Anotações: a nota, os valores fixos, o rastro |
| [007 — Comparar dois projetos](007_compare.md) | A/B e Δ, alinhamento e quando um delta não é confiável |
| [008 — Ouça e dirija usando o teclado](008_preview.md) | Transporte, velocidade, atalhos e reatribuição de teclas |
| [009 — Manter, desfazer e extrair os dados](009_projects.md) | O arquivo `.heyl`, desfazer, exportação para JSON/CSV/PNG/áudio |
| [010 — Altere a aparência, atualize, leia o log](010_appearance_and_log.md) | Temas, atualizações, instalação via CLI, log do aplicativo |
| [011 — Quando algo dá errado](011_errors.md) | Onde ocorre uma falha e como recuperar o processo |
| [012 — Faça uma análise, do início ao fim](012_tutorial.md) | Os capítulos em ordem: uma gravação, uma pergunta, uma rodada |
| [013 — Contribua com ideias, problemas e código](013_contributing.md) | Issues, pull requests e como trabalhar com um agente |
| [014 — Crie analisadores, código e gráficos](014_analysis-graphs.md) | Um gráfico tipado: nós do analisador, código Rhai, gráfico e destinos de exportação |
| [015 — Análise avançada: divida as faixas e represente graficamente a chamada](015_advanced_analysis.md) | Um caso real: um filtro de múltiplas saídas e um gráfico de análise em uma gravação de pássaro |
| [016 — Trabalhar com o agente integrado](016_agent.md) | Modo de agente: provedor, modelo, área de trabalho, bate-papo e histórico, modo cooperativo |

O 012 é um capítulo de conclusão, não uma nova seção: ele percorre uma única análise, desde “o que é esse som” até “aqui está o arquivo”, e remete de volta ao capítulo responsável por cada etapa.

## Um projeto para acompanhar

Os capítulos que ensinam a usar a janela também estão disponíveis como um guia em vídeo narrado: cada um é reproduzido em sincronia com o aplicativo em execução, com legendas, atalhos de teclado e o cursor real. A gravação é feita a partir do próprio aplicativo, portanto não pode se desviar do conteúdo escrito. Há também dois vídeos mais longos: [Faça uma análise, do início ao fim](012_tutorial.md), que percorre os capítulos em ordem, e [Divida as faixas e represente graficamente a chamada](015_advanced_analysis.md), um caso avançado sobre uma gravação de pássaro; ambos também estão transcritos, para que você possa acompanhá-los sem som.

Os exemplos provêm de uma gravação: um prelúdio de Grieg com um loop de 31 segundos definido como a janela de análise, e as anotações que registram o motivo pelo qual esse loop foi escolhido. Ao abrir esse projeto e seguir um capítulo, os números em uma imagem correspondem aos da seguinte. O capítulo de comparação acrescenta um segundo projeto, mais curto, para que haja algo com que comparar.

## O mesmo trabalho, para um agente

Um agente aciona o mesmo mecanismo por meio do Model Context Protocol (MCP) ou da CLI em lote. A referência para essa interface está contida neste manual, de modo que os dois nunca entram em conflito:

| Página | Índice |
| --- | --- |
| [Operando o mecanismo de análise](audio-analysis/SKILL.md) | Qual interface utilizar e o fluxo de trabalho comum a ambos |
| [Servidor MCP](audio-analysis/mcp.md) | Ferramentas, abas, janelas, projetos, anotações, exportação |
| [CLI em lote](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analisadores](audio-analysis/analyzers.md) | Para que serve cada ferramenta e em que situações ela não é a mais adequada |
| [Gráficos de filtro e sintetizador](audio-analysis/graphs.md) | Catálogo de nós, DOT, subsistemas, design de som |
| [Gráficos de análise](audio-analysis/analysis-graphs.md) | Analisador → Rhai → nós `viz:*` / `export`, DOT, `get_graph` / `set_analysis_graph` / `run_analysis_graph` |
| [Agente integrado](016_agent.md) | O agente no aplicativo: configurações, Bate-papo/Histórico, sandbox, delegação cooperativa |

Cada capítulo abaixo termina com uma ou duas chamadas que executam sua função, de modo que a camada de agente nunca fica longe do local onde você aprendeu a tarefa.
