---
slug: 012-tutorial
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 012 — Faça uma análise completa, do início ao fim

**Resumindo.** Cada capítulo aborda uma parte da janela. Este aqui os organiza da seguinte forma: uma gravação, uma pergunta, uma etapa — identifique o som, delimite a parte relevante, caracterize-a, reproduza o loop em mais de uma ferramenta, anote as evidências, ouça, compare e extraia os dados.

Esta é a versão escrita do vídeo de quatro minutos acima, e cada tela nele contida foi gravada a partir do aplicativo. Siga as instruções no projeto de exemplo e os números em uma imagem corresponderão aos da seguinte.

![Janela de análise do exemplo, medida pelo espectro](../assets/005-spectrum.png)

## A forma de um passe

Cinco passos, repetidos até que a pergunta seja respondida:

| Mover | Pergunta à qual responde | Onde |
| --- | --- | --- |
| **Pergunte** | O que estou prestando atenção? | sua própria cabeça, então [003](003_timeline.md) |
| **Quadro** | Em que parte da gravação está a pergunta? | a janela de análise |
| **Medida** | O que os números indicam sobre essa parte? | os analisadores |
| **Verificar** | As duas medições independentes coincidem? | uma segunda ferramenta, depois seu ouvido |
| **Manter** | O que eu quero poder mostrar mais tarde? | anotações, o projeto, uma exportação |

Uma análise não é um processo linear: uma verificação que falha faz com que você volte a definir o enquadramento de uma perspectiva diferente, e um enquadramento que você não consegue defender faz com que você volte a fazer uma pergunta mais específica.

## 1. Diga qual é o som

Abra uma fonte — um arquivo, uma captura ou uma renderização de sintetizador ([002](002_sources.md)). Antes de fazer qualquer medição, verifique a barra “Fontes”: o nome do arquivo, a taxa de amostragem, o número de canais e como o áudio será salvo (**incorporado** no arquivo `.heyl` ou **vinculado** ao caminho).

Dois fatores determinam o significado dos demais números. A taxa de amostragem define a frequência mais alta que você pode perceber. O número de canais determina se você analisa uma faixa ou a mixagem final. Uma gravação que não possa ser descrita em uma única linha é uma gravação que você interpretará erroneamente.

## 2. Formule a pergunta

A Linha do Tempo contém toda a gravação; a faixa sombreada é a **janela de análise**, e é a única parte que qualquer ferramenta tem permissão para medir ([003](003_timeline.md)).

![A linha do tempo, a janela e a barra de canais](../assets/003-timeline.png)

1. Arraste pelo gráfico de onda para selecionar, da mesma forma que você seleciona um texto; arraste uma borda para ajustar.
2. Ou digite limites exatos: o ícone do lápis ao lado do valor exibido abre as opções **Início**, **Fim** e **Duração**.
3. As setas ao lado permitem avançar e retroceder pelas janelas recentes, de modo que é fácil comparar as diferentes opções de enquadramento.

O trecho de exemplo do filme vai de **1:00.00 a 1:31.20** — um loop de 31,2 segundos de um prelúdio de Grieg. Curto o suficiente para ser ouvido duas vezes, longo o suficiente para conter uma frase.

**O zoom não ajusta o enquadramento.** Role a tela para ampliar; pressione `0` para ajustar à imagem original e `Z` para ampliar até o tamanho da janela. O zoom altera o que você vê, mas nunca o que é medido.

## 3. Descreva-o

Comece com uma visão geral e, depois, aprofunde-se. Cada uma delas responde a uma pergunta diferente sobre a mesma janela, e todas compartilham uma única grade de configurações.

| Ferramenta | Informa que | Fique atento a |
| --- | --- | --- |
| *Espectro* | quais frequências transportam energia, em toda a janela | calcula a média do tempo ausente |
| *Especrograma* | para onde essa energia se move e onde ela permanece | o brilho não é o mesmo que o volume |
| *Intensidade sonora (momentânea)* | O vaivém, em LUFS | não precisa de calibração para ter significado |
| *Pitch (pYIN)* | o fundamental como uma linha | em acordes densos, na maioria das vezes não indica a altura do som |
| *Tempo* / *Inícios* | o pulso e onde ocorrem as crises | leia o símbolo de confiança antes do número |

Abra uma ferramenta na seção da barra de atividades ou pesquise na barra lateral por palavra-chave — ao digitar “brilho”, você encontrará *Centroide espectral*. A ferramenta é aberta uma vez: ao clicar nela novamente, o foco passa para a aba correspondente.

**Leia primeiro a linha abaixo do título do gráfico.** Ela indica o pico, as configurações efetivamente utilizadas e o número de quadros. Se esses valores não forem os que você esperava, o gráfico ainda não responde à sua pergunta.

![Os parâmetros de análise compartilhados, que toda ferramenta aberta lê](../assets/005-params.png)

**Uma grade.** Barra de ferramentas → controles deslizantes: **Tamanho da FFT**, **Salto / sobreposição**, **Janela**, **Taxa de análise**, **Sobreposição aleatória**, **Intervalo de frequência**, além dos parâmetros do modelo. A edição de uma grade reabre todas as ferramentas abertas, pois elas descrevem o mesmo sinal. O botão **Parâmetros** de cada ferramenta contém opções que pertencem exclusivamente àquela medição — um gate em dB, um limiar YIN — e nunca afeta outra ferramenta.

## 4. Formule a pergunta de forma específica

Quando você souber, mais ou menos, onde o som muda, pare de navegar: digite na janela. Todas as ferramentas abertas são executadas novamente apenas nesse trecho, e o gráfico é atualizado em vez de mostrar uma visualização desatualizada.

A Linha do Tempo também permite acessar as opções diretamente no local: clique com o botão direito do mouse na forma de onda para selecionar *Definir início da janela aqui*, *Definir fim da janela aqui*, *Adicionar uma anotação aqui*, *Janela: fonte completa*, *Ampliar para a janela*, *Ajustar tudo* e *Alinhar à grade e aos marcadores*.

![Menu de contexto da Linha do Tempo](../assets/003-menu.png)

O **alinhamento automático** está desativado por padrão. Ative-o quando for necessário que um manipulador se alinhe à grade da régua ou a um marcador; deixe-o desativado quando quiser o quadro exato para o qual você arrastou.

**Em seguida, faça um laço.** Um laço só é um laço se suas duas pontas se encaixarem. Três leituras, três ferramentas:

| Verificar | Ferramenta | O que poderia revelar isso? |
| --- | --- | --- |
| Nível | *RMS do quadro* | os quadros do envelope inicial e final apresentam diferenças de nível |
| Brilho | *Centroide espectral* | o centroide salta em Hz ao longo da junção |
| Altura | *Pitch (pYIN)* | as mudanças fundamentais, ou não são relatadas, em uma extremidade |

`frameRms` mostra detalhes no nível do sample apenas em uma janela curta — uma janela de 31 segundos amplia o intervalo para milissegundos; portanto, use-a como um envelope, e não como um medidor com precisão de sample. Em uma fonte polifônica, uma trilha de afinação que não apresenta nenhum valor é uma resposta correta, e não uma falha.

## 5. Anote as evidências

Uma **anotação** é uma nota sua anexada a um momento ou a um intervalo, com os valores e configurações que a geraram congelados nela ([006](006_annotations.md)).

![Uma anotação selecionada, desenhada na Linha do Tempo e em todos os gráficos baseados no tempo](../assets/006-annotations.png)

1. Pressione `N` para adicionar um na cabeça de reprodução ou use **+** no trilho, na barra de ferramentas da Linha do Tempo ou ao clicar com o botão direito do mouse em um gráfico.
2. Escreva em Markdown; a primeira linha se tornará o título.
3. Pressione `Cmd/Ctrl+Enter` para salvar. Escrever uma nota nunca move a janela nem o cursor de reprodução.
4. Selecione-o para vê-lo representado na barra, na faixa de anotações da Linha do Tempo e em todos os gráficos temporais ao mesmo tempo.

O importante é o instantâneo congelado. Se você alterar a FFT posteriormente ou executar a ferramenta novamente, o cartão mantém o que você viu; quando a leitura em tempo real se desvia, ela é exibida riscada ao lado da leitura congelada.

## 6. Ouvir

Os números reduzem o número de candidatos; o ouvido decide ([008](008_preview.md)).

- `Space` reproduz a janela de análise em loop; `Shift+Space` interrompe a reprodução e mantém o cursor de reprodução na posição atual.
- `L` alterna o modo de loop, `F` acompanha o indicador de reprodução e a exibição da posição é `playhead / source duration`.
- Reduza a velocidade no menu pop-up de velocidade: a escala é logarítmica, e a velocidade altera o que você ouve, nunca o que é medido.
- O indicador de reprodução compartilhado é exibido em todos os gráficos baseados no tempo; assim, qualquer momento que você ouvir é um momento que você pode visualizar.

Se um loop passar pelas três verificações de costura e soar contínuo, trata-se de um loop. Se houver um clique, volte ao passo 4 com uma janela mais restrita.

## 7. Controle-o pelo teclado

Cada comando tem uma combinação de teclas. `?` abre **Atalhos de teclado**, que lista cada comando por categoria com sua combinação atual; uma nova atribuição entra em vigor imediatamente, e uma combinação já utilizada em um escopo sobreposto é rejeitada, em vez de ser subtraída silenciosamente.

`Cmd/Ctrl+K` abre a paleta de comandos: todos os comandos, inclusive as ferramentas que você ainda não abriu, são executados a partir de uma única pesquisa.

## 8. Comparar, exportar, manter

**Comparar.** Uma comparação consiste em utilizar o mesmo analisador em dois **projetos**, cada um com sua própria janela, filtro e opções ([007](007_compare.md)). Abra a segunda gravação em sua própria janela e, em seguida, clique com o botão direito do mouse na aba do analisador → **Comparar com…**. Leia primeiro o ícone: quando estiver escrito **Alinhado** e a barra de notificação estiver em silêncio, o delta representa uma diferença no som. Quando as grades diferem, os filtros diferem ou as janelas mal se sobrepõem, trata-se apenas de um indicador.

![Uma comparação, com seu delta e suas ressalvas](../assets/007-compare.png)

**Exportar os dados.** Cada aba do analisador exporta *JSON* (um envelope autodescritivo), *CSV* (uma matriz acompanhada de metadados), o gráfico como *PNG* ou **Exporta todas as análises abertas** para uma única pasta ([009](009_projects.md)). A aba de atividade **Exportar** grava a própria janela de análise — Formato, Profundidade, Canais, opcionalmente por meio do gráfico de filtro — e nunca altera a fonte, o seletor ou a janela.

**Salve o projeto.** `Cmd/Ctrl+S` grava um arquivo `.heyl`: a fonte e seu modo de armazenamento, os gráficos, os parâmetros e as opções de cada ferramenta, a janela, as anotações, as abas abertas e quaisquer comparações salvas. Ao abri-lo mais tarde, a execução estará exatamente onde você a deixou.

## O filme, de Mark

| Mark | Capas |
| --- | --- |
| 0:00 | Capa, depois a janela, a fonte e a pergunta |
| 0:35 | Caracterizar: espectro, espectrograma, intensidade sonora, altura do som, andamento |
| 1:13 | Uma grade de configurações compartilhadas |
| 1:22 | Limites exatos, histórico da janela, zoom, menu do botão direito do mouse |
| 1:57 | Anotações: a nota e seus valores fixos |
| 2:15 | Verifique se a costura está nivelada, se tem brilho e se está bem esticada |
| 2:42 | Ouvir, transporte, atalhos, a paleta de comandos |
| 3:17 | Comparar, exportar os dados, exportar o áudio, salvar o projeto |

## Avançado — as chaves utilizadas por essa passagem

| Chave | Será que |
| --- | --- |
| `0` / `Z` / `=` / `-` | Ajustar à fonte / ajustar à janela / ampliar / reduzir |
| `[` / `]` | Defina o início e o fim do intervalo na posição do cursor de reprodução |
| `PageUp` / `PageDown` | Janela de análise anterior / próxima |
| `Space` / `Shift+Space` | Reproduzir ou pausar/parar |
| `L` / `F` | Repetir a janela / acompanhar o indicador de reprodução |
| `N` / `E` | Adicionar uma anotação no cursor de reprodução / editar a anotação selecionada |
| `Cmd/Ctrl+Enter` | Salvar uma anotação ou analisar a anotação selecionada |
| `?` / `Cmd/Ctrl+K` | Atalhos de teclado / paleta de comandos |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Salvar / desfazer |

## Por meio de um agente

A mesma rodada, uma chamada por jogada. Comece com um valor baixo e aumente apenas quando o resumo não for suficiente:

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

Um agente tem a mesma janela, as mesmas configurações e os mesmos números — e deve relatar a janela que mediu, pois uma leitura sem a janela não constitui evidência. A referência para toda a superfície é [a habilidade do agente](audio-analysis/SKILL.md).

## Na linha de comando

As partes de um passe que não precisam de janela nem de alto-falante são separadas de forma organizada:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

A reprodução e a imagem do gráfico permanecem no aplicativo: um lote não deve depender de um dispositivo, e um PNG precisa de uma tela.

## Onde cada capítulo aprofunda o assunto

| Procurado | Capítulo |
| --- | --- |
| As regiões, guias e janelas pop-up da janela | [001](001_shell.md) |
| Arquivos, capturas, renderizações de sintetizador, modos de armazenamento | [002](002_sources.md) |
| A janela, as faixas, o clique, o zoom | [003](003_timeline.md) |
| Gráficos de filtros e sintetizadores, DOT | [004](004_graphs.md) |
| Cada analisador e em que casos ele não é a ferramenta adequada | [005](005_analyzers.md) |
| Anotações, intervalos, a trilha congelada | [006](006_annotations.md) |
| A/B, alinhamento, quando um delta está localizado | [007](007_compare.md) |
| Transporte, velocidade, reencadernação | [008](008_preview.md) |
| O arquivo `.heyl`, desfazer, todas as exportações | [009](009_projects.md) |
| Temas, atualizações, o registro | [010](010_appearance_and_log.md) |
| Quando algo dá errado | [011](011_errors.md) |

Voltar ao [índice do manual](README.md)
