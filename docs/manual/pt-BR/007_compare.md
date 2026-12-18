---
slug: 007-compare
locale: pt-BR
sourceCommit: 58098e1
status: machine-translated
---

# 007 — Compare dois projetos

**Em resumo.** Hey Listen compara **projetos**, não duas faixas em uma única janela: o mesmo analisador aplicado a duas gravações, cada uma com sua própria janela, filtro e opções. A questão não é que as curvas sejam diferentes; o que importa é se elas diferem por um motivo no qual você possa confiar.

![Uma comparação, com seu delta e suas ressalvas](../assets/007-compare.png)

## Configure uma comparação

1. Abra a segunda gravação em sua própria janela de projeto: **Arquivo → Nova Janela**; em seguida, abra ou grave sua fonte.
2. No primeiro projeto, abra o analisador de seu interesse.
3. Clique com o botão direito do mouse na aba e selecione **Comparar com…** (ou use **Análise → Comparar com…** com o analisador em foco) e, em seguida, escolha o outro projeto.
4. Uma aba de comparação se abre ao lado. A é o projeto a partir do qual o senhor iniciou; B é a referência.
5. Leia primeiro o cabeçalho. Ele nomeia ambos os lados — projeto, janela, canal — e o ícone indica se eles estão **Alinhados**.

## Leia a diferença

**O gráfico.** Um gráfico de linhas representa A, B e Δ (B − A) juntos, com a escala do delta indicada na legenda acima dele (`Δ mean`, `max |Δ|`, correlação). Um mapa de calor ou uma visualização em matriz exibe um lado de cada vez e oferece uma opção para alternar entre A / B / Δ, pois duas imagens em uma mesma tela apenas se ocultariam mutuamente.

![Uma comparação matricial, alterada para Δ](../assets/007-matrix.png)

**A faixa de aviso.** Acima do gráfico, uma linha discreta para cada fato que uma comparação deve admitir:

- *Delta ao longo do intervalo comum …* — as duas janelas diferem em comprimento, portanto o delta abrange apenas a parte que elas compartilham.
- *Uma configuração difere — abra para visualizá-la* — por exemplo, canal, tamanho da FFT ou função de janela. Uma diferença entre configurações diferentes não é uma diferença.
- *Referência salva*, *Referência fechada* e *O áudio de referência é armazenado junto com a comparação…* descrevem o que realmente é o lado B.

**Tempo relativo.** Os lados se alinham no início de cada janela de análise, de modo que duas gravações de durações diferentes ainda possam ser comparadas de forma justa. **Ajuste fino B** desloca a referência nesse eixo relativo; **Redefinir** a retorna a zero.

## Avançado — como mantê-la e quando uma diferença não é confiável

A comparação permanece no projeto de origem. Fechar a aba de comparação ou a janela de referência mantém o último resultado — as atualizações em tempo real são interrompidas e um banner informa isso. O menu suspenso de referência redireciona para a mesma aba em vez de abrir outra, e **Abrir referência** / **Mostrar referência** traz o outro projeto para o primeiro plano. **Abrir em janela separada** atribui à comparação sua própria janela.

Uma comparação **salva** armazena o áudio da janela de referência, de modo que ela é reaberta sem o projeto de referência e ainda produz um delta após você alterar a FFT ou as opções da ferramenta; o áudio de referência é reanalisado na grade deste lado.

Confie em um delta quando o emblema indicar **Alinhado** e a faixa de aviso estiver em silêncio. Trate-o como um indicador quando as grades diferirem, os filtros diferirem ou as janelas mal se sobreporem: esses são os casos em que uma diferença pode decorrer da configuração, e não do som.

## Com um agente

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

A resposta contém os resumos de ambos os lados, os fatos de comparabilidade, o alinhamento relativo e o delta por família. `bOffset` desloca a referência no eixo relativo, exatamente como o **Fine-tune B** faz. O B é somente para leitura: uma comparação nunca altera o áudio, a janela, os parâmetros ou as guias do projeto de referência.

Leia `mismatches` e `alignment.common` antes de afirmar que há uma diferença. A última comparação bem-sucedida é armazenada no projeto proprietário; portanto, `save_project` a grava e o aplicativo a reabre como uma aba de comparação. `open_project_window` abre uma referência em uma segunda janela quando o senhor deseja observar uma comparação em tempo real.

## A partir da linha de comando

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` recorta ambos os lados até sua interseção no tempo absoluto, em vez de comparar no eixo relativo. `--save` grava o projeto de origem com os instantâneos de referência adicionados; é assim que um lote deixa registrada uma comparação que o aplicativo pode reabrir.

Próximo: [Ouça e controle com o teclado](008_preview.md)
