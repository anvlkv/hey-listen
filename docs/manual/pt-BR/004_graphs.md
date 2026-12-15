---
slug: 004-graphs
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 004 — Modele o som

**Resumindo.** Dois editores de gráficos alteram o áudio: o **Filter** processa a fonte antes que qualquer analisador a receba, e o **Synth** gera uma fonte própria. Ambos são construídos a partir dos mesmos nós e compartilham o mesmo formato de texto.

![Uma cadeia de filtros: entrada, modelagem de tom, espaço e um limitador](../assets/004-filter.png)

## Construa uma corrente

1. Abra **Gráficos** na barra de atividades e selecione **Filtro** ou **Synth**.
2. Adicione um nó: procure na paleta, clique nele ou arraste-o para a tela. Ao soltar um nó **sobre um fio**, ele será inserido entre os dois nós.
3. Conecte os nós arrastando-os de uma porta identificada para outra. Portas incompatíveis são rejeitadas, em vez de serem conectadas.
4. Ajuste os parâmetros de um nó no cartão correspondente. O menu de contexto desse nó permite reiniciá-lo.
5. Pressione **Layout** se o gráfico tiver se deslocado; a tela se ajusta automaticamente ao resultado.

![A paleta, onde é possível pesquisar todos os tipos de nós](../assets/004-palette.png)

Para ouvir e medir o sinal filtrado, ative a opção **Filtro** na barra de ferramentas da Linha do Tempo. Enquanto estiver ativado, todos os analisadores, a visualização prévia e a forma de onda exibem o sinal processado; comparar as duas formas de onda é a maneira de verificar o resultado do filtro.

Para um sintetizador, o gráfico é apenas a receita: abra **Fontes**, escolha **Sintetizador (gráfico)**, defina o **Comprimento** e pressione **Renderizar**. Consulte [Abrir, gravar ou sintetizar uma fonte](002_sources.md).

## Aninhar um subsistema

Um gráfico pode aninhar outro gráfico. O nó aninhado exibe uma miniatura; abra-o em uma aba separada para editá-lo, e o nó pai será atualizado à medida que você fizer isso. Use um subsistema quando uma cadeia pertencer a outra — um envio de reverberação, uma voz de bateria, um estágio de tom compartilhado — em vez de copiar seus nós para cada patch.

![Um subsistema aninhado com um snoop tap](../assets/004-subsystem.png)

## Avançado — saídas, tabelas e DOT

- **Várias saídas.** Conecte cada ramificação ao seu próprio nó `Output`. Cada saída é um canal independente, representado como uma faixa separada; assim, um filtro pode exibir, por exemplo, três bandas lado a lado. Os nós `Input` do gráfico determinam o canal *de origem* que cada ramificação lê.
- **Snoop.** Adicione um nó `snoop` para captar um sinal e observar seu nível em tempo real enquanto ajusta o gráfico.
- **Tabelas.** Os nós de tabela (tabelas de ondas, sequências de notas) mantêm suas linhas junto com o gráfico e são editados ou importados em sua própria aba.
- **Em uma janela separada.** Clique com o botão direito do mouse na aba do gráfico e selecione **Abrir em janela separada** para editar uma tela ampla ao lado do Workbench. O gráfico é o mesmo nos dois lugares.
- **Texto como formato.** A função **Exportar** gera um arquivo DOT; a função **Importar** o lê de volta. O mesmo texto controla a CLI e um agente, de modo que um patch pode sair do aplicativo e retornar inalterado — incluindo sistemas aninhados e as tabelas dentro deles.

| Chave | Será que |
| --- | --- |
| `Cmd/Ctrl+Enter` | Renderizar o sintetizador a partir de uma aba do gráfico |

As funções “Desfazer” e “Refazer” se aplicam à edição de um gráfico juntamente com o restante do projeto; consulte [Manter, desfazer e remover os dados](009_projects.md).

## Por meio de um agente

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

Uma sequência DOT é a forma canônica em ambas as direções: ler um gráfico, editar o texto e enviá-lo de volta. `list_nodes` e `get_node` provêm da mesma tabela que o analisador e o editor consultam; portanto, um nome de porta que um agente vê é um nome de porta que o aplicativo aceita.

## Na linha de comando

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` em `analyze` e `synth` aplica um gráfico para essa execução; em `project`, ele é salvo no arquivo, juntamente com seu estado (aplicado ou ignorado).

Próximo: [Medir o conteúdo da janela](005_analyzers.md)
