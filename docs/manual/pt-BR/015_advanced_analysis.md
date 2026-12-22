---
slug: 015-advanced-analysis
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 015 — Análise avançada: divida as bandas e represente graficamente o canto

**Em resumo.** Um segundo caso em uma gravação diferente: um **filtro de múltiplas saídas** divide uma gravação de pássaro com ruído em três bandas em três canais de saída, e um **gráfico de análise** vincula seus analisadores e uma transformação de Rhai à banda relevante, traçando então o espectro, a frequência de pico e a curva de altura tonal como resultados nomeados.

## O caso

A gravação tem 25,2 segundos de áudio mono a 22,05 kHz (o canto de um pássaro captado em um campo ruidoso). A questão é concreta:

- Qual banda transmite o canto?
- Em que frequência o canto atinge seu pico, entre os cantos mais altos?
- Qual é a altura do canto — e onde o rastreador não capta nenhum som?

Selecione o intervalo de **10,0 → 16,0 segundos** na Linha do Tempo: é nesse trecho que os chamados são mais nítidos. Tudo abaixo mede apenas essa janela; digite os limites com o lápis ao lado da leitura da janela para que Início, Fim e Duração sejam definidos simultaneamente.

## 1. Divida a gravação em bandas

Abra **Gráficos → Gráfico de filtro**. O gráfico de filtro consiste em uma entrada encaminhada para **vários nós `output`**, cada um em seu próprio canal:

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

As três saídas são **bandas**: o canal 0 corresponde ao ruído abaixo de 800 Hz, o canal 1 à banda de chamados (2,5–8 kHz) e o canal 2 ao som acima de 9 kHz. Importe o gráfico a partir de um arquivo `.dot` usando o botão de pasta ou conecte as portas manualmente — as portas são tipadas e uma conexão incompatível será recusada. Consulte [Moldar o som](004_graphs.md) para acessar o editor de gráficos e o catálogo de nós.

**Ative o Filtro** na barra de ferramentas da Linha do Tempo para que todos os analisadores, a visualização prévia e a forma de onda leiam a saída do gráfico. Como o gráfico declara mais de uma saída, a guia do filtro oferece um seletor de **Saída**; ele define a análise compartilhada `channel`:

| Saída | Banda | O que um espectro mostra |
| --- | --- | --- |
| Saída 1 (canal 0) | ruído grave, abaixo de 800 Hz | um pico baixo próximo a 86 Hz, cerca de 32 dB abaixo |
| Saída 2 (canal 1) | banda de chamada, 2,5–8 kHz | o canto do pássaro — um pico próximo a 5,37 kHz |
| Saída 3 (canal 2) | ar, acima de 9 kHz | quase nada |

Analise uma banda por vez selecionando sua saída: a mesma guia “Espectro” é executada novamente em outro canal sem alterar a fonte, a janela ou o gráfico. Esse é o objetivo de um filtro de múltiplas saídas — uma separação que você pode medir, não uma mistura que você precisa adivinhar.

## 2. Representar a faixa de canto em um único gráfico

Abra **Gráficos → Gráfico de análise**. O gráfico salvo percorre a mesma etapa que um fluxo de dados digitado ([Compor analisadores, código e gráficos](014_analysis-graphs.md)):

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

O script do nó `rhai` é o exemplo *Frequência de pico* da paleta Código (`fn main(spec)` sobre `freqs` e `magDb`; o script completo está na guia de código do nó).

- **Os nós analisadores associam-se ao seu próprio canal.** Tanto `spectrum` quanto `pitchYin` transportam `channel: 1` (a banda de chamada), de modo que o gráfico não depende da saída que a guia do filtro venha a exibir. Os parâmetros compartilhados de um nó substituem os do projeto apenas para esse nó específico.
- **O shaping é um parâmetro do nó.** `spectrum` define `includeData: true` (e `maxPoints` como “thin”) porque o nó Rhai lê suas matrizes `magDb` e `freqs`; `pitchYin` alimenta diretamente seu destino de gráfico, de modo que o destino recebe o resultado completo, independentemente do shaping.
- **O Rhai é a camada de integração.** Seu script retorna a frequência do intervalo mais forte como um `scalar` tipado; a saída `print` é exibida no **Console** da aba de código e no cartão do nó. O contrato exato está na habilidade `rhai` (`skills/rhai/SKILL.md`).
- **Os sinks são resultados nomeados.** Clique duas vezes no título de um sink para nomeá-lo; o nome é a entrada **Resultados** na barra lateral de gráficos e o título do gráfico. Executar o gráfico não abre os gráficos — abra um resultado a partir da barra lateral ou com **Abrir gráfico** no nó.

Clique em **Executar** na barra de ferramentas do gráfico (ou na guia de código Rhai — ambas executam o gráfico inteiro). As três leituras correspondem a uma passagem por uma janela:

| Resultado | Valor entre 10,0 e 16,0 s | Por que é confiável |
| --- | --- | --- |
| *Pico de chamada (Hz)* | 5372.53 | o bin mais intenso do espectro da banda de chamadas, lido pelo Rhai |
| *Espectro da banda de canto* | pico −32,07 dBFS | o espectro completo do canal 1, traçado pelo receptor de espectro |
| *Tom da banda de chamada* | mediana de 889,31 Hz, 42,75 % de sons vocálicos | YIN relata uma frequência fundamental apenas em chamados sonoros |

As lacunas na trilha de altura são parte da resposta: em uma fonte polifônica ou ruidosa, uma fração de voz bem abaixo de 100% é uma leitura correta, não uma falha. Verifique a janela e o canal antes de confiar em qualquer um dos números — o gráfico mostra ambos.

## Avançado — o que observar

- **A regra do canal.** A opção **Saída** da guia do filtro define o `channel` compartilhado; o `channel` próprio de um nó analisador o substitui para aquele nó. Um gráfico que fixa seus canais ainda fornece a mesma resposta quando a Saída da guia do filtro é alterada — e essa é a razão para fixá-los.
- **`includeData` é para Rhai, não para sinks.** Um sink de gráfico conectado diretamente a um analisador sempre recebe o resultado completo; um nó Rhai visualiza a pré-visualização compacta (estatísticas, sem matrizes), a menos que `includeData` esteja ativado.
- **Um filtro, três visualizações.** O gráfico do filtro é executado antes da visualização prévia e de todos os analisadores; as faixas da linha do tempo exibem uma faixa por canal de saída, para que o(a) senhor(a) possa ver as bandas que o gráfico está produzindo.
- **Salve-o.** Tanto o gráfico do filtro quanto o gráfico de análise estão no arquivo `.heyl` junto com a janela, os parâmetros e as anotações — reabra o projeto e a etapa estará exatamente onde a deixou.

## O filme, de Mark

| Marcar | Capas |
| --- | --- |
| 0:06 | A gravação, a barra “Fontes”, a janela de 10–16 s |
| 0:18 | Digitando Início / Fim / Duração |
| 0:27 | O gráfico do filtro de três bandas: uma entrada, três saídas |
| 0:38 | Ative o filtro e selecione a Saída 2 (a banda de chamadas) |
| 0:49 | O espectro da banda de canto atinge seu pico próximo a 5,4 kHz |
| 0:59 | Saída 1 — o ruído — na mesma aba de espectro |
| 1:09 | O gráfico de análise da banda de chamada: analisadores vinculados a canais, Rhai, sumidouros |
| 1:21 | A aba de código Rhai: entradas magDb e freqs, saída peakHz |
| 1:33 | Execute o gráfico inteiro; três resultados nomeados na barra lateral |
| 1:43 | Leitura do pico do canto: 5372,5 Hz |
| 1:51 | O gráfico do espectro da faixa de canto |
| 2:01 | A linha de tom da faixa de canto, lacunas e tudo mais |

## Com um agente

O mesmo caso, uma chamada por movimento:

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph` valida tipos, parâmetros, portas e tipos de arestas durante a instalação; assim, um gráfico inválido é rejeitado antes que qualquer cálculo seja realizado. `run_analysis_graph` apresenta o resumo de cada nó e o valor de cada sumidouro; a superfície completa constitui a referência do agente: [Gráficos de análise](audio-analysis/analysis-graphs.md) e [Gráficos de filtro e sintetizador](audio-analysis/graphs.md).

## A partir da linha de comando

A CLI em lote realiza a mesma operação no modo sem interface gráfica:

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0` é o ruído de fundo e `channel=1` é a banda de chamados; os canais de saída são os nós `output` do gráfico do filtro, exatamente como o aplicativo os lê.

## Onde for adequado

Este caso reúne [Moldar o som](004_graphs.md) e [Compor analisadores, código e gráficos](014_analysis-graphs.md) em uma gravação real; [Realizar uma análise, do início ao fim](012_tutorial.md) é a primeira passagem pelo mesmo ambiente de trabalho.

Voltar ao [índice do manual](README.md)
