---
slug: 005-analyzers
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 005 — Meça o que a janela contém

**Em resumo.** Os analisadores transformam a janela de análise em números que você pode ler, comparar e discutir. Todos eles medem a mesma janela com os mesmos parâmetros compartilhados; portanto, dois gráficos nunca discordam sobre o que é “o sinal”.

![O espectro da janela de 31,2 s do exemplo](../assets/005-spectrum.png)

## Escolha uma ferramenta de acordo com a pergunta

Comece pelo que deseja saber, não pela lista. Todas as ferramentas estão em `list_analyzers` e na barra lateral; esta tabela é o caminho mais curto entre uma pergunta e uma ferramenta.

| Pergunta | Abrir |
| --- | --- |
| Onde o som fica alto ou baixo? | *Forma de onda*, *Níveis*, *RMS do quadro* (domínio do tempo) |
| Quais frequências estão presentes? | *Espectro*, *Espectrograma* (Espectral) |
| Como a energia se distribui? | *Espectrograma de Mel*, *Cromograma*, *MFCC* (Espectral) |
| Quão brilhante ou opaco é? | *centróide espectral*, *rolloff*, *largura de banda*, *crista* (espectral) |
| É tonal ou ruidoso? | *planicidade espectral*, *razão harmônica*, *taxa de cruzamento por zero*, *tonalidade* |
| Onde ocorre a mudança no espectro? | *Fluxo espectral*, *Entropia espectral* |
| Qual altura tonal e quando? | *Tom (pYIN / YIN / autocorrelação)*, *Segmentos de nota* (Tom / melodia) |
| Com que rapidez e onde ocorrem os acertos? | *Tempo*, *Onsets*, *Downbeats* (Ritmo / tempo) |
| Qual é o nível de volume em termos absolutos? | *LUFS integrado*, *Faixa de intensidade sonora*, *Intensidade sonora (momentânea)* |
| Qual é o volume *aparente*? | *Intensidade sonora (sone/phon)*, *Nitidez*, *Rugosidade*, *Intensidade da flutuação*, *Mascaramento* (Percepção) |
| É o nível ou o tom que está oscilando? | *Modulação AM/FM* (Espectral) |

1. Selecione a seção na barra de atividades ou pesquise na barra lateral por nome ou palavra-chave — “brilho” localiza *Centroide espectral*.
2. Clique na ferramenta. Ela se transforma em uma guia do Workbench; ao abri-la novamente, o foco será direcionado para essa guia, em vez de criar uma segunda.
3. Leia primeiro a linha abaixo do título do gráfico: ela indica o pico, as configurações efetivamente utilizadas e a contagem de quadros. Se essas configurações não forem as que você esperava, o gráfico não está respondendo à pergunta que você fez.
4. Passe o cursor sobre o gráfico para ver os valores em um ponto específico. Clique com o botão direito do mouse para definir o início ou o fim da janela nesse ponto, ou para adicionar uma anotação.

## Leia o resultado

Cada ferramenta possui um pop-up **Sobre**: o que ela mede, como interpretá-la e quais são seus limites. Leia-o antes de confiar em um número, especialmente no caso das ferramentas perceptivas.

![A janela pop-up “Sobre”: o que a ferramenta mede e como interpretá-la](../assets/005-about.png)

*Leituras* (intensidade sonora integrada, amplitude de intensidade sonora) são números únicos. *Gráficos* (espectros, espectrogramas, traçados de altura, modulação) são eixos que você pode examinar. *Tabelas*, como os segmentos de notas detectados, associam cada linha a um tempo e a um nível. Alguns gráficos incluem um cartão de detalhamento para o ponto sob o ponteiro.

## Avançado — dois níveis de configurações

**Compartilhados** (Barra de ferramentas → ícone dos controles deslizantes): **Tamanho da FFT**, **Salto/sobreposição**, **Janela**, **Taxa de análise**, **Sobreposição aleatória**, **Faixa de frequência**, além dos parâmetros do modelo — a banda de busca de afinação e o nível de calibração. A edição de um desses parâmetros reinicia todas as ferramentas abertas, pois elas descrevem o mesmo sinal.

![Os parâmetros de análise compartilhados, que todas as ferramentas abertas leem](../assets/005-params.png)

**Por ferramenta** (o botão **Params** na aba): opções que pertencem a uma única medição, como um gate em dB ou um limiar YIN. Elas nunca afetam outra ferramenta.

**Enquanto está em execução.** Uma ferramenta lenta mantém sua aba aberta, mostra o progresso e pode ser **cancelada**. Uma execução substituída por uma janela mais recente é descartada, em vez de ser concluída silenciosamente e gerar um resultado incorreto.

**As ferramentas perceptivas precisam de calibração.** Intensidade sonora, nitidez, aspereza, intensidade de flutuação, tonalidade e mascaramento apresentam valores próximos de zero enquanto `calibrationDbSpl` é 0, pois as unidades absolutas precisam de uma referência. Trate os modelos como orientação: eles são calibrados em relação a um sinal de referência, não em relação à verdadeira pressão sonora da sua gravação.

## Com um agente

Um agente obtém o mesmo catálogo e os mesmos resultados, em três níveis de detalhamento. Comece com o nível mais básico e avance apenas quando o resumo não for suficiente:

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` realiza o cálculo sem abrir uma aba; `transient: true` significa que a janela, os parâmetros e as opções da chamada não alteram o projeto.
- `channels: [0, 1]` executa a mesma ferramenta uma vez por canal de saída; é assim que se comparam as bandas de um filtro de múltiplas saídas em uma única chamada.
- `noteMetrics.bounds` fornece cada intervalo de nota detectado, mesmo na resposta compacta, de modo que a segmentação não necessita das matrizes completas.
- Respostas decimadas assumem por padrão o valor `maxPointsMode: "poi"` (ponto de interesse): pontos finais, valores mínimo e máximo de cada coluna, picos e vales proeminentes, transições abruptas e os quadros mais ricos e mais monótonos de uma matriz ou espectrograma são preservados; o restante do “orçamento” é distribuído pelas lacunas maiores. Insira `"uniform"` para espaçamento uniforme.

## A partir da linha de comando

Um analisador para uma janela ou uma ferramenta para várias janelas:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

O envelope é o mesmo que o MCP retorna: janela e configurações efetivas, um resumo canônico e o resultado. `--format json` gera o formato autodescritivo; `--format csv` gera uma matriz ampla, além de seu sidecar de proveniência.

Próximo: [Mantenha o que encontrar](006_annotations.md)
