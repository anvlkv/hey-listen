---
slug: 003-timeline
locale: pt-BR
sourceCommit: 58098e1
status: machine-translated
---

# 003 — Formule a pergunta na Linha do Tempo

**Em resumo.** A Linha do Tempo contém toda a gravação. A **janela de análise** é a parte que cada analisador avalia; portanto, é aqui que uma pergunta vaga (“onde ocorre a mudança?”) se transforma em uma pergunta específica (“o que acontece entre 52,0 e 83,2 segundos?”).

![A Linha do Tempo com sua janela e barra de canais](../assets/003-timeline.png)

## Defina a janela de análise

1. Arraste pelo gráfico de onda para selecionar uma nova janela de análise, da mesma forma que você seleciona texto.
2. Arraste qualquer uma das bordas para ajustá-la.
3. Ou digite números exatos: o botão de lápis ao lado da exibição abre *Início*, *Fim* e *Duração*. As setas ao lado dele permitem avançar e retroceder pelas janelas recentes.
4. Execute novamente o que estiver aberto — ao mover a janela, todos os analisadores abertos são executados novamente na nova região. Os gráficos se ajustam a ela, em vez de exibirem uma visualização desatualizada.
5. **Ampliar para a janela** enquadra a seleção; **Ajustar toda a fonte** mostra tudo.

![Os campos numéricos da janela, para uma janela que o senhor já conhece](../assets/003-window.png)

Essas duas últimas são ferramentas diferentes: uma altera o que o senhor *vê*, a outra altera o que o senhor *mede*. A leitura acima da forma de onda sempre indica tanto a janela quanto a duração da fonte, de modo que as duas nunca sejam confundidas.

## Leia as faixas

No áudio multicanal, cada canal recebe sua própria faixa, com uma barra que seleciona a faixa que o senhor ouve e analisa, além de uma mixagem mono. A faixa selecionada se destaca.

Um gráfico de filtro pode produzir vários canais de saída (um nó `Output` para cada um). Enquanto o filtro é aplicado, as faixas de origem permanecem como plano de fundo e cada saída é desenhada sobre elas na cor filtrada, uma linha de faixa por saída — `Output 1`, `Output 2`, … na trilha. Cada ramificação é visível, analisável e reproduzível lado a lado. Qual canal *de origem* o gráfico lê é uma questão interna do próprio gráfico, definida pelos `Ch` (`-1` downmixes) do seu nó `Input`.

## Avançado — o menu, o alinhamento e o zoom

Clique com o botão direito do mouse na forma de onda para acessar as ações rápidas: *Definir início da janela aqui*, *Definir fim da janela aqui*, *Adicionar uma anotação aqui*, *Janela: fonte completa*, *Ampliar para a janela*, *Ajustar tudo* e *Alinhar à grade e aos marcadores*.

![Menu de clique com o botão direito da Linha do Tempo](../assets/003-menu.png)

O **alinhamento automático** está desativado por padrão. Ative-o quando um manipulador precisar ser posicionado na grade da régua ou em um marcador, em vez de sob o seu ponteiro; desative-o quando desejar o quadro exato para o qual você arrastou.

**Amplie e role a tela.** Role o cursor sobre a forma de onda para ampliar e use a barra na parte inferior para deslocar a imagem enquanto estiver ampliada. O zoom e a janela de análise são independentes — o zoom nunca reexecuta uma ferramenta.

| Chave | Faz |
| --- | --- |
| `←` / `→` | Mova o cursor de reprodução (1% do intervalo visível); `Shift` por dez passos |
| `Alt+←` / `Alt+→` | Mova o cursor de reprodução em um quadro de amostra |
| `Home` / `End` | Posicione o cursor no início/fim da fonte |
| `[` / `]` | Defina o início e o fim da janela na posição do cursor de reprodução |
| `PageUp` / `PageDown` | Janela de análise anterior / seguinte |
| `Z` | Amplie a visualização para a janela de análise |
| `0` | Adapte todo o texto original |
| `=` / `-` | Aumentar/diminuir o zoom |

A Linha do Tempo indica o que uma ação do teclado realizou — o tempo e a janela — para que o senhor possa definir uma janela sem precisar observar os números. As teclas de reprodução e repetição estão em [Ouvir e controlar pelo teclado](008_preview.md).

## Com um agente

A janela é um argumento em cada chamada; portanto, um agente formula a pergunta explicitamente:

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` também aceita `start`/`end` para uma chamada. Por padrão, esses valores são gravados de volta no projeto (de modo que a janela na tela acompanhe); passe `transient: true` para medir uma região sem alterar a janela do projeto. `get_state.window` informa a janela atual.

## Na linha de comando

As janelas são a unidade de trabalho da CLI. Um intervalo ou uma lista deles:

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Um arquivo de janela contém um `start,end[,tool,tool…]` por linha, com `#` comentários; assim, um lote pode medir todos os intervalos candidatos em uma única execução. `compare` segue o mesmo princípio para cada lado (`--a-start`, `--b-start`, …) além de `--overlap`, que recorta ambos os lados até sua interseção em tempo absoluto.

Próximo: [Moldar o som](004_graphs.md)
