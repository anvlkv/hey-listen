---
slug: 004-graphs
locale: pt-BR
sourceCommit: 58098e1
status: machine-translated
---

# 004 — Modele o som

**Em resumo.** Dois editores de grafos alteram o áudio: o **Filter** processa a fonte antes que qualquer analisador a detecte, e o **Synth** gera uma fonte própria. Ambos são construídos a partir dos mesmos nós e compartilham o mesmo formato de texto.

![Uma cadeia de filtros: entrada, modelagem de tom, espaço e um limitador](../assets/004-filter.png)

## Construa uma cadeia

1. Abra **Gráficos** na barra de atividades e selecione **Filtro** ou **Synth**.
2. Adicione um nó: pesquise na paleta, clique nele ou arraste-o para a tela. Soltar um nó **sobre um fio** o insere entre os dois nós.
3. Conecte os nós arrastando de uma porta identificada para outra. Portas incompatíveis são rejeitadas, em vez de conectadas.
4. Ajuste os parâmetros de um nó em seu cartão. Seu menu de contexto reinicializa o nó.
5. Clique em **Layout** se o gráfico estiver desalinhado; a tela se ajustará automaticamente ao resultado.

![A paleta, onde é possível pesquisar todos os tipos de nós](../assets/004-palette.png)

Para ouvir e medir o sinal filtrado, ative o **Filter** na barra de ferramentas da Linha do Tempo. Enquanto ele estiver aplicado, todos os analisadores, a visualização prévia e a forma de onda lerão o sinal processado; comparar as duas formas de onda é a maneira de verificar o que o gráfico fez.

Para um sintetizador, o gráfico é apenas a receita: abra **Fontes**, escolha **Synth (gráfico)**, defina **Duração** e pressione **Renderizar**. Consulte [Abrir, gravar ou sintetizar uma fonte](002_sources.md).

## Aninhar um subsistema

Um gráfico pode aninhar outro gráfico. O nó aninhado exibe uma miniatura; abra-o em uma aba separada para editá-lo, e o nó pai será atualizado à medida que o fizer. Utilize um subsistema quando uma cadeia pertencer a outra — um envio de reverberação, uma voz de bateria, um estágio de tom compartilhado — em vez de copiar seus nós para cada patch.

![Um subsistema aninhado com um snoop tap](../assets/004-subsystem.png)

## Avançado — saídas, tabelas e DOT

- **Várias saídas.** Conecte cada ramificação ao seu próprio nó `Output`. Cada saída é um canal independente, representado como uma faixa separada; assim, um filtro pode exibir, por exemplo, três bandas lado a lado. Os nós `Input` do gráfico selecionam o canal *de origem* que cada ramificação lê.
- **Snoop.** Adicione um nó `snoop` para monitorar um sinal e observar seu nível em tempo real enquanto ajusta o gráfico.
- **Tabelas.** Os nós de tabela (tabelas de ondas, sequências de notas) carregam suas linhas junto com o gráfico e são editados ou importados em sua própria aba.
- **Janela própria.** Clique com o botão direito do mouse na aba do gráfico e selecione **Abrir em janela separada** para editar uma tela ampla ao lado do Workbench. Trata-se do mesmo gráfico em ambos os locais.
- **Texto como formato.** **Exportar** grava um arquivo DOT; **Importar** o lê de volta. O mesmo texto controla a CLI e um agente, de modo que um patch pode sair do aplicativo e retornar inalterado — incluindo sistemas aninhados e as tabelas dentro deles.

| Chave | Faz |
| --- | --- |
| `Cmd/Ctrl+Enter` | Renderize o sintetizador a partir de uma aba de gráfico |

As funções “Desfazer” e “Refazer” se aplicam a uma edição no gráfico juntamente com o restante do projeto; consulte [Manter, desfazer e extrair os dados](009_projects.md).

## Com um agente

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

Uma sequência DOT é a forma canônica em ambas as direções: ler um gráfico, editar o texto e enviá-lo de volta. `list_nodes` e `get_node` provêm da mesma tabela que o analisador e o editor leem; portanto, um nome de porta que um agente vê é um nome de porta que o aplicativo aceita.

## A partir da linha de comando

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` em `analyze` e `synth` aplica um gráfico para aquela execução; em `project`, ele é salvo no arquivo, juntamente com seu estado aplicado/ignorada.

Próximo: [Meça o que a janela contém](005_analyzers.md)
