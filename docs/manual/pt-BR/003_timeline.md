---
slug: 003-timeline
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 003 — Enquadre a pergunta na linha do tempo

**Resumindo.** A linha do tempo contém toda a gravação. A **janela de análise** é a parte que cada analisador avalia; portanto, é aqui que uma pergunta vaga (“onde ocorre a mudança?”) se transforma em uma pergunta específica (“o que acontece entre 52,0 e 83,2 segundos?”).

![A linha do tempo com sua janela e trilho de canal](../assets/003-timeline.png)

## Definir a janela de análise

1. Arraste o cursor pela forma de onda para selecionar uma nova janela de análise, da mesma forma que você seleciona um texto.
2. Arraste qualquer uma das bordas para ajustá-la.
3. Ou digite números exatos: o botão com o símbolo de um lápis ao lado do visor abre as opções *Início*, *Fim* e *Duração*. As setas ao lado dele permitem avançar e retroceder pelas janelas recentes.
4. Reexecute o que estiver aberto — ao mover a janela, todos os analisadores abertos são reexecutados na nova região. Os gráficos são reajustados a ela, em vez de exibirem uma visualização desatualizada.
5. **Ampliar para a janela** enquadra a seleção; **Ajustar toda a fonte** mostra tudo.

![Os campos numéricos da janela, para uma janela que você já conhece](../assets/003-window.png)

Essas duas últimas são ferramentas diferentes: uma altera o que você *vê*, a outra altera o que você *mede*. A exibição acima da forma de onda sempre indica tanto a janela quanto a duração da fonte, de modo que as duas nunca sejam confundidas.

## Observe as faixas

No áudio multicanal, cada canal recebe sua própria faixa, com uma barra que permite selecionar a faixa que você deseja ouvir e analisar, além de um downmix mono. A faixa selecionada se destaca.

Um gráfico de filtro pode produzir vários canais de saída (um nó `Output` para cada um). Enquanto o filtro é aplicado, as faixas de origem permanecem como plano de fundo e cada saída é desenhada sobre elas na cor filtrada, uma linha de faixa por saída — `Output 1`, `Output 2`, … na trilha. Cada ramificação é visível, analisável e reproduzível lado a lado. Qual canal *de origem* o gráfico lê é uma questão interna do próprio gráfico, definida pelos `Ch` (`-1` downmixes) do nó `Input`.

## Avançado — o menu, o alinhamento e o zoom

Clique com o botão direito do mouse na forma de onda para acessar as ações rápidas: *Definir início da janela aqui*, *Definir fim da janela aqui*, *Adicionar uma anotação aqui*, *Janela: fonte completa*, *Ampliar para a janela*, *Ajustar tudo* e *Alinhar à grade e aos marcadores*.

![Menu de contexto da Linha do Tempo](../assets/003-menu.png)

O **alinhamento automático** está desativado por padrão. Ative-o quando quiser que um manipulador se alinhe à grade da régua ou a um marcador, em vez de ficar sob o ponteiro; desative-o quando quiser o quadro exato para o qual você arrastou.

**Ampliar e rolar.** Passe o cursor sobre a forma de onda para ampliar e use a barra na parte inferior para deslocar a imagem enquanto estiver ampliada. O zoom e a janela de análise são independentes — o zoom nunca reexecuta uma ferramenta.

| Chave | Será que |
| --- | --- |
| `←` / `→` | Mover o indicador de reprodução (1% do intervalo visível); `Shift` para dez passos |
| `Alt+←` / `Alt+→` | Mova o cursor de reprodução em um quadro de amostra |
| `Home` / `End` | Posicionar o cursor no início/fim da fonte |
| `[` / `]` | Defina o início e o fim do intervalo na posição do cursor de reprodução |
| `PageUp` / `PageDown` | Janela de análise anterior / próxima |
| `Z` | Amplie a visualização para a janela de análise |
| `0` | Ajustar todo o código-fonte |
| `=` / `-` | Aumentar/diminuir o zoom |

A Linha do Tempo informa o que cada ação no teclado fez — a hora e a janela — para que você possa selecionar uma janela sem precisar ficar olhando os números. As teclas de reprodução e repetição estão em [Ouvir e controlar pelo teclado](008_preview.md).

## Por meio de um agente

A janela é um argumento em todas as chamadas; por isso, o agente formula a pergunta de forma explícita:

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` também aceita `start`/`end` para uma chamada. Por padrão, esses valores são gravados de volta no projeto (de modo que a janela na tela acompanha essa alteração); passe `transient: true` para medir uma região sem alterar a janela do projeto. `get_state.window` informa o valor atual.

## Na linha de comando

As janelas são a unidade de trabalho da CLI. Um span ou uma lista deles:

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Um arquivo de janela contém um `start,end[,tool,tool…]` por linha, com `#` comentários, de modo que um lote pode avaliar todos os intervalos candidatos em uma única execução. `compare` segue o mesmo princípio para cada lado (`--a-start`, `--b-start`, …) mais `--overlap`, que recorta ambos os lados até sua interseção em tempo absoluto.

Próximo: [Modele o som](004_graphs.md)
