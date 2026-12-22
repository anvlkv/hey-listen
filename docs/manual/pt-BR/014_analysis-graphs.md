---
slug: 014-analysis-graphs
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 014 — Componha analisadores, código e gráficos

**Em resumo.** Um **gráfico de análise** combina as ferramentas deste manual em um fluxo de dados tipado: os nós analisadores leem a fonte e a janela, um nó de código Rhai transforma seus resultados, e um destino de gráfico desenha um valor ou um destino `export` grava um arquivo. Um gráfico é executado como um todo, é salvo com o projeto e é o mesmo gráfico que um agente executa como DOT.

![O gráfico de análise: nós de analisador, código Rhai e destino de gráfico](../assets/014-graph.png)

## Construa um gráfico

1. Abra **Gráficos** na barra de atividades e selecione **Gráfico de análise**. Um novo projeto é aberto com o exemplo padrão: um nó analisador *Spectrum* alimentando uma transformação de ganho Rhai, que, por sua vez, alimenta um sumidouro *Spectrum chart*.
2. Adicione um nó a partir de uma das paletas com abas: **Analisadores** (agrupados pelas seções da barra lateral), **Código** (do tipo `rhai` mais seus trechos, agrupados por categoria) ou **Resultados** (todos os sumidouros de gráfico, seguidos do sumidouro *Exportar para arquivo*). Clique em uma entrada ou arraste-a para a tela.
3. Conecte os nós arrastando de uma porta de saída para uma porta de entrada. Cada porta é identificada com sua **Família** (`spectrum`, `series`, `notes`, `scalar`, …); a legenda no canto inferior esquerdo mapeia a Família para a cor e o Eixo para o padrão da linha. Um destino de gráfico verifica a família e rejeita uma porta incompatível; uma entrada `rhai` ou `export` aceita qualquer família.
4. Abra os **Parâmetros** de um nó em seu cartão para definir a janela opcional **Início** / **Fim**, os parâmetros de análise compartilhados, as opções próprias da ferramenta e o formato do resultado. Os valores de um nó substituem os padrões do projeto apenas para esse nó.
5. Clique em **Executar** na barra de ferramentas. O gráfico realiza cálculos sobre a fonte atual e a janela de análise; um gráfico sem destino de gráfico ainda é executado, portanto, um gráfico apenas de cálculo funciona. **Limpar** (o botão da lixeira) redefine o gráfico para o exemplo padrão.
6. Abra um gráfico na seção **Resultados** na barra lateral de gráficos — ou pelo botão **Abrir gráfico** em um nó de destino. O Run não abre gráficos automaticamente para você.

![A guia de código do Rhai, com seu botão “Executar” e console](../assets/014-rhai.png)

## Escreva um nó Rhai

Um nó `rhai` é a camada de transformação em ambiente isolado: ele filtra, reformula e deriva valores a partir do que um analisador produz. Seu cartão gerencia as portas e abre a aba de código.

- **Portas** residem no cartão. Adicione, renomeie e remova **Entradas**; adicione, renomeie e remova **Saídas**, escolhendo a **Família** e o **Eixo** de cada saída. A ordem das entradas corresponde à ordem dos parâmetros do script; os índices das portas de saída seguem a ordem alfabética de seus nomes.
- **Editar** (o botão do lápis) abre a guia **Código Rhai** do nó no Workbench. Ela contém um editor de altura total que oferece as portas de entrada declaradas como sugestões de preenchimento, seu próprio botão **Executar**, um link para a **documentação do Rhai** em [`https://rhai.rs/book/`](https://rhai.rs/book/) e o **Console** abaixo.
- **Arquivo de script.** Um nó executa um `script` embutido por padrão. O botão de pasta seleciona um arquivo `.rhai` (relativo ao diretório do projeto); apenas um nó baseado em arquivo exibe o campo de arquivo, com botões para navegar ou retornar a um script embutido. `script` e `scriptFile` são mutuamente exclusivos.
- **Execução e console.** A saída de `print` e `debug` é capturada (delimitada) e retornada com a execução: o **Console** da aba de código exibe todas as linhas, e o cartão do nó exibe a última delas.
- **Sandbox.** O mecanismo desativa `import` e `eval` e não registra funções do host — um script não pode ler arquivos. Limites de operação, profundidade, string, matriz e mapa restringem cada execução. Os pacotes **rhai-sci** (estatística e álgebra linear) e **rhai-rand** (números aleatórios), incluídos no pacote, estão disponíveis além do núcleo da linguagem. O subconjunto restrito, as regras de função de entrada e o formato de retorno aceito por Família estão na habilidade `rhai`: [`.agents/skills/rhai/SKILL.md`](https://github.com/anvlkv/hey-listen/blob/main/.agents/skills/rhai/SKILL.md).

## Escreva ou desenhe um resultado

- **Destinadores de gráficos** — cada renderizador de gráficos possui um destinador `viz:<kind>` (`viz:series`, `viz:spectrum`, `viz:spectrogram`, `viz:matrix`, `viz:events`, `viz:notes`, `viz:modulation`, `viz:waveform`, `viz:scalar`). Ele exibe o valor calculado em sua própria aba, endereçada por cada nó de destino. Clique duas vezes no título de um sink para nomeá-lo; o nome é sua entrada **Resultados** e o título do gráfico. Seus parâmetros `xField` / `yField` / `colorField` substituem o mapeamento padrão do renderizador. Um gráfico conectado diretamente a um analisador recebe o resultado completo, mesmo quando a própria modelagem do analisador é compacta.
- **Exportar** (a opção *Exportar para arquivo* na paleta Resultados) grava sua entrada em um arquivo em vez de desenhá-la: `path` é absoluto ou relativo ao diretório do projeto (as pastas ausentes são criadas), e `format` é `json` ou `csv`. Sua entrada não é tipada, portanto aceita o resultado moldado de um analisador ou o valor de uma porta Rhai.

## Avançado — formatação, texto e salvamento

**Parâmetros do nó analisador.** Cada nó analisador contém, além de suas próprias opções de ferramenta: `start` / `end` (segundos da fonte; se estiver vazio, utiliza a janela do projeto), os parâmetros compartilhados (`fftSize`, `hop` como uma fração de `fftSize`, `randomizedOverlap`, `windowFn`, `channel`, `resampleTo`, `freqMinHz`, `freqMaxHz`), e a configuração que uma chamada MCP `run_analysis` recebe:

- **Apenas resumo** (`summaryOnly`) alimenta o mapa de resumo canônico em vez de dados.
- **Incluir dados** (`includeData`) retorna as matrizes de resultados brutos em vez da visualização compacta. Essa opção está desativada por padrão; portanto, um nó Rhai alimentado por um analisador visualiza estatísticas, e não matrizes — ative-a (e defina **Pontos máximos** para reduzir os dados) antes que um script leia `magDb` ou `values`.
- **Pontuação máxima** (`maxPoints`) reduz séries e matrizes quando os dados são incluídos.
- **Eixo** (`array` ou `compact`) define um eixo de tempo uniforme como “a cada vez” ou como `{ start, hop, length, end }`.

**Valores Rhai.** O resultado modelado de um analisador chega como um mapa ou array Rhai simples; uma entrada não conectada chega como a unidade `()`. Uma saída retorna o valor diretamente; várias saídas retornam um mapa indexado pelo nome da porta. O valor retornado é verificado estruturalmente em relação à Família declarada.

**O DOT e o arquivo do projeto.** O gráfico é parte do conteúdo do projeto: ele é salvo no arquivo `.heyl` (`LAYOUT.graphs.analysis`) com as posições de seus nós, e as etapas de desfazer/refazer de suas edições são mantidas junto com o restante do projeto. O DOT é a forma de texto canônica para intercâmbio e para um agente: `get_graph { graph: "analysis" }` o lê e `set_analysis_graph` envia um gráfico editado. Ao contrário do Filter e do Synth, o editor de análise não possui um botão próprio de importação/exportação de DOT. O rótulo de registro de um nó com múltiplas portas deve listar suas portas na ordem entradas-saídas, e um nome de porta que comece com uma letra cardinal deve ser colocado entre aspas; utilize o esboço de `get_node` em vez de tentar adivinhar qualquer uma das opções.

**Instale as habilidades do agente.** No pop-up **AI** da barra de ferramentas (com **MCP** selecionado), a opção **Instalar habilidades** copia as habilidades `audio-analysis` e `rhai` incluídas no pacote para uma pasta de sua escolha, de modo que seu agente tenha o mesmo catálogo, as convenções DOT e o contrato Rhai descritos neste capítulo. O agente integrado já as possui — no modo **Agente**, ele constrói, valida e executa o mesmo gráfico do [Chat](016_agent.md).

## Com um agente

```text
get_graph          { graph: "analysis" }                  # canonical DOT, layout and spec
list_nodes         { graph: "analysis" }                  # analyzers, viz:* sinks, rhai, export
get_node           { graph: "analysis", kind: "rhai" }    # one kind and its DOT skeleton
set_analysis_graph { graphFile: "graph.dot" }             # install and validate (or graph: null)
run_analysis_graph { summaryOnly: true }                  # compute the installed graph
run_analysis_graph { graphFile: "graph.dot", includeData: true, maxPoints: 256 }
```

- `get_graph` retorna DOT, o `spec` estruturado e o `layout` do editor (no aplicativo). `set_analysis_graph` valida tipos, parâmetros, portas e tipos de arestas na instalação, de modo que um gráfico inválido é rejeitado antes que qualquer cálculo seja executado.
- `run_analysis_graph` responde a `{ graph, window, params, nodes, rhai, visualizers, exports }`. `nodes` mapeia cada ID de analisador para seu resumo (e resultado, quando solicitado), `rhai` mapeia cada ID de nó para suas portas e `console` capturado, `visualizers` mapeia cada ID de destino para seu valor e `exports` relata o caminho, o formato e os bytes de cada exportação.
- Os valores `summaryOnly` / `includeData` / `maxPoints` / `axis` da chamada delimitam a resposta, independentemente da própria modelagem de cada nó. Na ponte, a execução de um gráfico instalado também exibe seus gráficos na janela; um `graph` de execução única não altera nenhuma guia.
- Dê preferência à passagem de `graphFile` para um gráfico DOT de várias linhas: um argumento de string JSON pode perder suas quebras de linha antes que o analisador o detecte.
- O agente integrado executa as mesmas chamadas — nós analisadores, transformações `rhai`, receptores `viz:*` e `export` — a partir do Chat rail; consulte [016](016_agent.md).

A visão completa — tipos de nós, regras de portas e rótulos de registros, o envelope e as armadilhas — está na referência do agente: [Operando o mecanismo de análise](audio-analysis/SKILL.md), [Gráficos de análise](audio-analysis/analysis-graphs.md), [Servidor MCP](audio-analysis/mcp.md) e [Gráficos de filtro e síntese](audio-analysis/graphs.md) para as convenções compartilhadas do DOT.

## A partir da linha de comando

A CLI em lote ainda não possui um comando para gráficos de análise: `hey-listen-cli` executa um analisador por vez (`analyze`), e seu comando `nodes` lista o catálogo de filtros/sintetizadores. Para um gráfico de análise em um script ou CI, utilize o servidor MCP sem interface gráfica (`hey-listen-cli --mcp`) com `set_analysis_graph` e `run_analysis_graph`.

## Onde isso se encaixa

O gráfico de análise reutiliza os mesmos analisadores, janela e parâmetros compartilhados que o restante do aplicativo — consulte [Medir o que a janela contém](005_analyzers.md), [Realizar uma análise de ponta a ponta](012_tutorial.md) e [Análise avançada: dividir as faixas e representar graficamente a chamada](015_advanced_analysis.md) para um exemplo prático. Para os gráficos de áudio, consulte [Modele o som](004_graphs.md).

Voltar ao [índice do manual](README.md)
