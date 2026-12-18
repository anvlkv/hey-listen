---
slug: 012-tutorial
locale: pt-BR
sourceCommit: 58098e1
status: machine-translated
---

# 012 — Faça uma análise, do início ao fim

**Em resumo.** Cada capítulo aborda uma região da janela. Este capítulo os organiza em sequência: uma gravação, uma pergunta, uma etapa — identifique o som, delimite a parte relevante, caracterize-a, comprove o loop em mais de uma ferramenta, registre as evidências, ouça, compare e extraia os dados.

Trata-se da versão escrita do vídeo acima, e todas as telas nele contidas foram gravadas a partir do aplicativo. Siga-o no projeto de exemplo e os números em uma imagem corresponderão aos da seguinte.

![A janela de análise do exemplo, medida pelo espectro](../assets/005-spectrum.png)

## A forma de uma passagem

Cinco etapas, repetidas até que a pergunta seja respondida:

| Mover | Pergunta à qual responde | Onde |
| --- | --- | --- |
| **Pergunte** | O que estou procurando ao ouvir? | sua própria cabeça, então [003](003_timeline.md) |
| **Enquadrar** | Qual parte da gravação corresponde à pergunta? | a janela de análise |
| **Medir** | O que os números revelam sobre essa parte? | os analisadores |
| **Verificar** | Duas leituras independentes concordam entre si? | uma segunda ferramenta e, em seguida, seu ouvido |
| **Mantenha** | O que eu desejo poder mostrar posteriormente? | anotações, o projeto, uma exportação |

Uma análise não é um fluxo de trabalho: uma verificação que falha leva-o de volta a definir um enquadramento diferente, e um enquadramento que não consiga defender leva-o de volta a fazer uma pergunta mais específica.

## 1. Descreva o que é o som

Abra uma fonte — um arquivo, uma captura ou uma renderização de sintetizador ([002](002_sources.md)). Antes de medir qualquer coisa, verifique a barra “Fontes”: o nome do arquivo, a taxa de amostragem, o número de canais e como o áudio será mantido ao salvar (**incorporado** no arquivo `.heyl` ou **vinculado** ao caminho).

Dois fatos determinam o que os demais números podem significar. A taxa de amostragem define a frequência mais alta que o senhor pode perceber. O número de canais determina se o senhor analisará uma faixa ou a mixagem final. Uma gravação que o senhor não consiga descrever em uma linha é uma gravação que o senhor interpretará erroneamente.

## 2. Defina a questão

A Linha do Tempo contém toda a gravação; a faixa sombreada é a **janela de análise**, e é a única parte que qualquer ferramenta tem permissão para medir ([003](003_timeline.md)).

![A linha do tempo, a janela e a barra de canais](../assets/003-timeline.png)

1. Arraste pela forma de onda para selecionar, da mesma forma que você seleciona texto; arraste uma borda para ajustar.
2. Ou digite limites exatos: o lápis ao lado da leitura abre **Início**, **Fim** e **Duração**.
3. As setas ao lado permitem avançar e retroceder pelas janelas recentes, de modo que as opções de enquadramento podem ser comparadas com facilidade.

O exemplo do filme abrange **1:00.00 → 1:31.20** — um loop de 31,2 segundos de um prelúdio de Grieg. Curto o suficiente para ser ouvido duas vezes, longo o suficiente para conter uma frase.

**O zoom não é o enquadramento.** Role para ampliar, pressione `0` para ajustar à fonte, `Z` para ampliar até a janela. O zoom altera o que você vê, nunca o que é medido.

## 3. Caracterize-o

Comece de forma ampla e, em seguida, refine. Cada uma dessas respostas aborda uma questão diferente sobre a mesma janela, e todas elas compartilham uma única grade de configurações.

| Ferramenta | Informa a você | Fique atento a |
| --- | --- | --- |
| *Espectro* | quais frequências transportam energia, ao longo de toda a janela | isso representa, em média, o tempo gasto |
| *Espectrograma* | para onde essa energia se move e onde ela se mantém | brilho não é volume |
| *Intensidade sonora (momentânea)* | O empurrar e puxar, em LUFS | não requer calibração para ser significativo |
| *Tom (pYIN)* | o fundamental como uma linha | em acordes densos, na maioria das vezes não indica nenhuma altura |
| *Tempo* / *Inícios* | o pulso e onde estão os ataques | Leia o nível de confiança antes do número |

Abra uma ferramenta da seção na barra de atividades ou pesquise na barra lateral por palavra-chave — “brilho” localiza *Centroide espectral*. Uma ferramenta é aberta uma vez: clicar nela novamente focaliza sua aba.

**Leia primeiro a linha abaixo do título do gráfico.** Ela indica o pico, as configurações efetivamente utilizadas e a contagem de quadros. Se esses valores não forem os que você esperava, o gráfico ainda não está respondendo à sua pergunta.

![Os parâmetros de análise compartilhados, que todas as ferramentas abertas leem](../assets/005-params.png)

**Uma grade.** Barra de ferramentas → controles deslizantes: **Tamanho da FFT**, **Salto/sobreposição**, **Janela**, **Taxa de análise**, **Sobreposição aleatória**, **Faixa de frequência**, além dos parâmetros do modelo. A edição de um deles reexecuta todas as ferramentas abertas, pois elas descrevem o mesmo sinal. O botão **Parâmetros** de cada ferramenta contém opções que pertencem exclusivamente àquela medição — um gate em dB, um limiar YIN — e nunca afeta outra ferramenta.

## 4. Torne a pergunta específica

Assim que souber, aproximadamente, onde o som muda, pare de navegar: digite na janela. Cada ferramenta aberta é executada novamente apenas nesse trecho, e seu gráfico se ajusta novamente, em vez de exibir uma visualização desatualizada.

A Linha do Tempo também responde diretamente no local: clique com o botão direito do mouse na forma de onda para *Definir início da janela aqui*, *Definir fim da janela aqui*, *Adicionar uma anotação aqui*, *Janela: fonte completa*, *Ampliar para a janela*, *Ajustar tudo* e *Alinhar à grade e aos marcadores*.

![O menu de clique com o botão direito da Linha do Tempo](../assets/003-menu.png)

O **alinhamento automático** está desativado por padrão. Ative-o quando um identificador precisar se alinhar à grade da régua ou a um marcador; mantenha-o desativado quando desejar o quadro exato para o qual você arrastou.

**Em seguida, crie um loop.** Um loop só é um loop se suas duas extremidades corresponderem. Três leituras, três ferramentas:

| Verifique | Ferramenta | O que poderia denunciá-lo |
| --- | --- | --- |
| Nível | *Frame RMS* | os quadros do primeiro e do último envelope diferem em nível |
| Brilho | *Centroide espectral* | o centroide salta em Hz ao longo da junção |
| Tom | *Tom (pYIN)* | as mudanças fundamentais, ou não são relatadas, em uma extremidade |

`frameRms` mostra detalhes no nível da amostra apenas em uma janela curta — uma janela de 31 segundos amplia o intervalo para milissegundos; portanto, utilize-a como um envelope, não como um medidor com precisão de amostra. Em uma fonte polifônica, uma trilha de afinação que não relata nada é uma resposta verdadeira, não uma falha.

## 5. Anote as evidências

Uma **anotação** é a sua nota anexada a um momento ou a um intervalo, com os valores e configurações que a produziram congelados em seu interior ([006](006_annotations.md)).

![Uma anotação selecionada, desenhada na Linha do Tempo e em todos os gráficos baseados no tempo](../assets/006-annotations.png)

1. Pressione `N` para adicionar um no cursor de reprodução, ou use **+** na trilha, na barra de ferramentas da Linha do Tempo ou ao clicar com o botão direito do mouse em um gráfico.
2. Escreva em Markdown; a primeira linha se tornará o título.
3. Pressione `Cmd/Ctrl+Enter` para salvar. Escrever uma nota nunca move a janela nem o indicador de reprodução.
4. Selecione-o para vê-lo representado na trilha, na faixa de anotações da Linha do Tempo e em todos os gráficos baseados no tempo ao mesmo tempo.

O instantâneo congelado é o ponto principal. Altere a FFT posteriormente ou execute a ferramenta novamente, e o cartão manterá o que você viu; quando a leitura em tempo real se desviar, ela será exibida riscada ao lado da versão congelada.

## 6. Ouça

Os números reduzem o número de candidatos; o ouvido decide ([008](008_preview.md)).

- `Space` reproduz a janela de análise em loop; `Shift+Space` interrompe e mantém o cursor de reprodução.
- `L` alterna o loop, `F` acompanha o indicador de reprodução, e a leitura da posição é `playhead / source duration`.
- Diminua a velocidade no popover de velocidade: a escala é logarítmica, e a velocidade altera o que você ouve, nunca o que é medido.
- O indicador de reprodução compartilhado é desenhado em todos os gráficos baseados no tempo; assim, um momento que o senhor ouve é um momento que o senhor pode ler.

Se um loop passar pelas três verificações de continuidade e soar contínuo, trata-se de um loop. Se houver um clique, volte à etapa 4 com uma janela mais restrita.

## 7. Controle-o pelo teclado

Cada comando possui um acorde. `?` abre **Atalhos de Teclado**, que lista cada comando por categoria com sua combinação atual; uma reatribuição de atalho entra em vigor imediatamente, e um acorde já utilizado em um escopo sobreposto é recusado, em vez de ser subtraído silenciosamente.

`Cmd/Ctrl+K` abre a paleta de comandos: todos os comandos, incluindo ferramentas que você ainda não abriu, são executados a partir de uma única pesquisa.

## 8. Compare, exporte, mantenha

**Comparar.** Uma comparação consiste em utilizar o mesmo analisador em dois **projetos**, cada um com sua própria janela, filtro e opções ([007](007_compare.md)). Abra a segunda gravação em sua própria janela e, em seguida, clique com o botão direito do mouse na guia do analisador → **Comparar com…**. Leia primeiro o ícone: quando ele indicar **Alinhado** e a faixa de aviso estiver em silêncio, o delta representa uma diferença no som. Quando as grades diferem, os filtros diferem ou as janelas mal se sobrepõem, trata-se apenas de um indicador.

![Uma comparação, com seu delta e suas ressalvas](../assets/007-compare.png)

**Exporte as evidências.** Cada guia do analisador exporta *JSON* (um envelope autodescritivo), *CSV* (uma matriz acompanhada de metadados), o gráfico como *PNG* ou **Exporta todas as análises abertas** para uma única pasta ([009](009_projects.md)). A guia de atividade **Exportar** grava a própria janela de análise — Formato, Profundidade, Canais, opcionalmente por meio do gráfico de filtro — e nunca altera a fonte, o seletor ou a janela.

**Mantenha o projeto.** `Cmd/Ctrl+S` cria um arquivo `.heyl`: a fonte e seu modo de armazenamento, os gráficos, os parâmetros e as opções por ferramenta, a janela, as anotações, as abas abertas e quaisquer comparações salvas. Ao abri-lo posteriormente, a etapa estará exatamente onde a senhor(a) a deixou.

## 9. Elabore a análise

Quando uma questão exigir mais de uma leitura ao mesmo tempo, coloque as ferramentas em um **gráfico de análise** ([014](014_analysis-graphs.md)). Abra **Gráficos → Gráfico de análise**: o exemplo padrão é um analisador *Spectrum* alimentando uma transformação de Rhai, que, por sua vez, alimenta um *gráfico de espectro*.

- A paleta com abas contém os tipos de nós: **Analisadores** (agrupados por seção), **Código** (o tipo `rhai` e seus trechos) e **Resultados** (destinadores de gráficos e **Exportar para arquivo**). Os nós são conectados porta a porta; cada porta transporta uma Família, e um destinador de gráfico rejeita uma Família incompatível.
- O botão de lápis de um nó Rhai abre sua guia **Código Rhai**: edite o script, pressione o botão **Executar** e leia a saída `print` capturada no **Console** abaixo. No cartão, as portas são declaradas por nó, e um arquivo `.rhai` pode substituir o script embutido.
- **Executar** calcula o gráfico, mas não abre os gráficos. Cada destino de gráfico é uma entrada nomeada na seção **Resultados** da barra lateral de gráficos — ou **Abrir gráfico** no nó — e é aberto quando solicitado.

O gráfico é salvo no arquivo `.heyl` junto com o restante da passagem, e o DOT é o mesmo gráfico para um agente (`get_graph`, `set_analysis_graph`, `run_analysis_graph`).

## O filme, de Mark

| Mark | Índice |
| --- | --- |
| 0:00 | Aborde, em seguida, a janela, a fonte e a pergunta |
| 0:35 | Caracterize: espectro, espectrograma, intensidade sonora, altura, andamento |
| 1:13 | Uma grade de configurações compartilhadas |
| 1:22 | Limites exatos, histórico da janela, zoom, o menu do botão direito do mouse |
| 1:57 | Anotações: a nota e seus valores fixos |
| 2:15 | Comprove a transição em nível, brilho e tom |
| 2:42 | Ouvir, transportar, atalhos, a paleta de comandos |
| 3:17 | Compare, exporte os dados, exporte o áudio, salve o projeto |
| 3:51 | Elabore o gráfico de análise: nós, a paleta com abas, a aba de código Rhai e um resultado |

## Avançado — as chaves utilizadas nesta etapa

| Chave | Faz |
| --- | --- |
| `0` / `Z` / `=` / `-` | Ajustar a fonte / ampliar a janela / ampliar / reduzir |
| `[` / `]` | Defina o início e o fim da janela no cursor de reprodução |
| `PageUp` / `PageDown` | Janela de análise anterior / seguinte |
| `Space` / `Shift+Space` | Reproduzir ou pausar/parar |
| `L` / `F` | Repita a janela / siga o indicador de reprodução |
| `N` / `E` | Adicione uma anotação no cursor de reprodução / edite a selecionada |
| `Cmd/Ctrl+Enter` | Salve uma anotação ou analise a selecionada |
| `?` / `Cmd/Ctrl+K` | Atalhos de teclado / paleta de comandos |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Salvar / desfazer |

## Com um agente

A mesma etapa, uma chamada por ação. Comece com o mínimo e aumente apenas quando o resumo não for suficiente:

```text
get_state          { }                                      # source, window, params, mode
set_analysis_window { start: 60.0, end: 91.2 }
run_analysis       { tool: "spectrum", summaryOnly: true }
run_analysis       { tool: "spectralCentroid", summaryOnly: true }
run_analysis       { tool: "pitchPyin", summaryOnly: true }
create_annotation  { time: 60.0, tool: "spectralCentroid", title: "Seam, brightness",
                     body: "First and last centroid agree within the window." }
preview            { start: 60.0, end: 91.2, loop: true }
compare_analysis   { tool: "spectrum", with: "reference-1", summaryOnly: true }
export_analysis    { tool: "spectrum", format: "json", path: "out/spectrum.json" }
save_project       { path: "pass.heyl" }
```

Um agente recebe a mesma janela, as mesmas configurações e os mesmos números — e deve relatar a janela que mediu, pois uma leitura sem sua janela não constitui evidência. A referência para toda a superfície é [a habilidade do agente](audio-analysis/SKILL.md).

## A partir da linha de comando

As partes de uma passagem que não requerem janela ou alto-falante devem ser agrupadas de forma organizada:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

A reprodução e a imagem do gráfico permanecem no aplicativo: um lote não deve depender de um dispositivo, e um PNG requer uma tela.

## Onde cada capítulo se aprofunda

| Procurado | Capítulo |
| --- | --- |
| As regiões, guias e janelas pop-up da janela | [001](001_shell.md) |
| Arquivos, capturas, renderizações de sintetizador, modos de armazenamento | [002](002_sources.md) |
| A janela, as faixas, o alinhamento, o zoom | [003](003_timeline.md) |
| Filtre e sintetize gráficos, DOT | [004](004_graphs.md) |
| Cada analisador e em que casos ele é a ferramenta errada | [005](005_analyzers.md) |
| Anotações, intervalos, o rastro congelado | [006](006_annotations.md) |
| A/B, alinhamento, quando existe um desvio | [007](007_compare.md) |
| Transporte, velocidade, reatribuição | [008](008_preview.md) |
| O arquivo `.heyl`, desfazer, todas as exportações | [009](009_projects.md) |
| Temas, atualizações, o registro | [010](010_appearance_and_log.md) |
| Quando algo dá errado | [011](011_errors.md) |
| Nós “Analyzer”, “Rhai” e “chart” em um grafo tipado | [014](014_analysis-graphs.md) |

Voltar ao [índice do manual](README.md)
