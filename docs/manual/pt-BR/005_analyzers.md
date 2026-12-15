---
slug: 005-analyzers
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 005 — Medir o que está na janela

**Resumindo.** Os analisadores transformam a janela de análise em números que você pode ler, comparar e discutir. Todos eles medem a mesma janela com os mesmos parâmetros compartilhados; portanto, dois gráficos nunca entram em desacordo sobre o que é “o sinal”.

![O espectro da janela de 31,2 s do exemplo](../assets/005-spectrum.png)

## Escolha uma ferramenta de acordo com a pergunta

Comece pelo que você quer saber, não pela lista. Todas as ferramentas estão em `list_analyzers` e na barra lateral; esta tabela é o caminho mais curto entre uma pergunta e uma ferramenta.

| Pergunta | Abrir |
| --- | --- |
| Em que pontos o som fica alto ou baixo? | *Forma de onda*, *Níveis*, *RMS do quadro* (domínio do tempo) |
| Quais frequências estão presentes? | *Espectro*, *Espectrograma* (Espectral) |
| Como a energia se distribui? | *Espectrograma de Mel*, *Cromograma*, *MFCC* (espectral) |
| É muito brilhante ou opaco? | *Centroide espectral*, *decadência*, *largura de banda*, *pico* (espectral) |
| É um som tonal ou ruidoso? | *planicidade espectral*, *razão harmônica*, *taxa de passagem por zero*, *tonalidade* |
| Onde ocorre a mudança no espectro? | *Fluxo espectral*, *Entropia espectral* |
| Qual arremesso e quando? | *Afinação (pYIN / YIN / autocorrelação)*, *Segmentos de notas* (Afinação / melodia) |
| Qual é a velocidade e onde ocorrem os impactos? | *Tempo*, *Inícios*, *Batidas fortes* (Ritmo / tempo) |
| Quão alto em termos absolutos? | *LUFS integrado*, *Faixa de intensidade sonora*, *Intensidade sonora (momentânea)* |
| Qual é o volume *aparente*? | *Intensidade sonora (sone/phon)*, *Nitidez*, *Asperidade*, *Intensidade da flutuação*, *Mascaramento* (Percepção) |
| É o nível ou o tom que está oscilando? | *Modulação AM/FM* (Spectral) |

1. Selecione a seção na barra de atividades ou pesquise na barra lateral por nome ou palavra-chave — ao pesquisar “brilho”, você encontrará *Centroide espectral*.
2. Clique na ferramenta. Ela se transforma em uma aba do Workbench; ao abri-la novamente, o foco vai para essa aba, em vez de criar uma segunda.
3. Leia primeiro a linha abaixo do título do gráfico: ela indica o pico, as configurações efetivamente utilizadas e o número de quadros. Se essas configurações não forem as que você esperava, o gráfico não está respondendo à pergunta que você fez.
4. Passe o mouse sobre o gráfico para ver os valores em um ponto específico. Clique com o botão direito do mouse para definir o início ou o fim da janela nesse ponto ou para adicionar uma anotação.

## Leia o resultado

Cada ferramenta possui uma janela pop-up **Sobre**: o que ela mede, como interpretá-la e quais são seus limites. Leia-a antes de confiar em um número, especialmente no caso das ferramentas perceptivas.

![A janela pop-up “Sobre”: o que a ferramenta mede e como interpretá-la](../assets/005-about.png)

*Valores de leitura* (intensidade sonora integrada, amplitude de intensidade sonora) são números únicos. *Gráficos* (espectros, espectrogramas, traçados de altura, modulação) são eixos que você pode examinar. *Tabelas*, como os segmentos de notas detectados, associam cada linha a um tempo e a um nível. Alguns gráficos incluem um cartão de detalhamento para o ponto sob o ponteiro.

## Avançado — dois níveis de configurações

**Compartilhado** (Barra de ferramentas → ícone dos controles deslizantes): **Tamanho da FFT**, **Passo/sobreposição**, **Janela**, **Taxa de análise**, **Sobreposição aleatória**, **Faixa de frequência**, além dos parâmetros do modelo — a faixa de busca de tom e o nível de calibração. A edição de um desses parâmetros reinicia todas as ferramentas abertas, pois elas descrevem o mesmo sinal.

![Os parâmetros de análise compartilhados, que toda ferramenta aberta lê](../assets/005-params.png)

**Por ferramenta** (o botão **Params** na aba): opções que pertencem a uma única medição, como um gate em dB ou um limiar YIN. Elas nunca afetam outra ferramenta.

**Enquanto estiver em execução.** Uma ferramenta de execução lenta mantém sua aba aberta, mostra o progresso e pode ser **cancelada**. Uma execução substituída por uma janela mais recente é descartada, em vez de ser concluída silenciosamente e exibir o resultado incorreto.

**As ferramentas perceptivas precisam de calibração.** Intensidade sonora, nitidez, aspereza, intensidade da flutuação, tonalidade e mascaramento apresentam valores próximos de zero, enquanto `calibrationDbSpl` é igual a 0, pois as unidades absolutas precisam de uma referência. Trate os modelos como orientação: eles são calibrados em relação a um sinal de referência, não em relação à pressão sonora real da sua gravação.

## Por meio de um agente

Um agente recebe o mesmo catálogo e os mesmos resultados, em três níveis de detalhamento. Comece com o nível mais básico e passe para o seguinte somente quando o resumo não for suficiente:

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` executa o cálculo sem abrir uma aba; `transient: true` significa que a janela, os parâmetros e as opções da chamada não alteram o projeto.
- `channels: [0, 1]` executa a mesma ferramenta uma vez por canal de saída; essa é a maneira de comparar as bandas de um filtro com múltiplas saídas em uma única chamada.
- `noteMetrics.bounds` fornece todos os intervalos de notas detectados, mesmo na resposta compacta; portanto, a segmentação não precisa das matrizes completas.

## Na linha de comando

Um analisador em uma janela ou uma ferramenta em várias janelas:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

O envelope é o mesmo que o MCP retorna: janela e configurações efetivas, um resumo canônico e o resultado. `--format json` grava o formulário autodescritivo; `--format csv` grava uma matriz ampla, juntamente com seu sidecar de proveniência.

Próximo: [Guarde o que encontrar](006_annotations.md)
