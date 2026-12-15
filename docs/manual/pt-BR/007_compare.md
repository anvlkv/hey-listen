---
slug: 007-compare
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 007 — Comparar dois projetos

**Resumindo.** O Hey Listen compara **projetos**, e não duas faixas em uma única janela: trata-se do mesmo analisador aplicado a duas gravações, cada uma com sua própria janela, filtro e opções. A questão não é que as curvas sejam diferentes; o que importa é saber se elas diferem por um motivo em que você possa confiar.

![Uma comparação, com seu delta e suas ressalvas](../assets/007-compare.png)

## Configurar uma comparação

1. Abra a segunda gravação em uma janela de projeto separada: **Arquivo → Nova Janela** e, em seguida, abra ou grave sua fonte.
2. No primeiro projeto, abra o analisador de seu interesse.
3. Clique com o botão direito do mouse na aba correspondente e selecione **Comparar com…** (ou use **Análise → Comparar com…** com o analisador em destaque) e, em seguida, selecione o outro projeto.
4. Uma aba de comparação é aberta ao lado. A é o projeto a partir do qual você começou; B é a referência.
5. Leia primeiro o cabeçalho. Ele identifica ambos os lados — projeto, janela, canal — e o ícone indica se eles estão **alinhados**.

## Leia a diferença

**O gráfico.** Um gráfico de linhas representa A, B e Δ (B − A) juntos, com a escala do delta indicada na legenda acima dele (`Δ mean`, `max |Δ|`, correlação). Um mapa de calor ou uma visualização em matriz exibe um lado por vez e oferece uma opção para alternar entre A / B / Δ, pois duas imagens na mesma tela apenas se ocultariam uma à outra.

![Uma comparação de matrizes, com a Δ invertida](../assets/007-matrix.png)

**A faixa de observações.** Acima do gráfico, uma linha discreta para cada fato que uma comparação precisa reconhecer:

- *Diferença no intervalo comum …* — as duas janelas têm comprimentos diferentes, portanto a diferença abrange apenas a parte que elas têm em comum.
- *1 configuração difere — abra para ver* — por exemplo, canal, tamanho da FFT ou função de janela. Uma diferença entre configurações diferentes não é uma diferença.
- *Referência salva*, *Referência encerrada* e *O áudio de referência está armazenado junto com a comparação…* descrevem o que realmente é o lado B.

**Tempo relativo.** As linhas laterais se alinham no início de cada janela de análise, de modo que duas gravações de durações diferentes ainda possam ser comparadas de forma justa. **Ajuste fino B** desloca a referência nesse eixo relativo; **Redefinir** a retorna a zero.

## Avançado — como mantê-lo e quando um delta não é confiável

A comparação permanece no projeto ativo. Ao fechar a aba de comparação ou a janela de referência, o último resultado é mantido — as atualizações em tempo real são interrompidas e um banner informa isso. O menu suspenso de referência redireciona para a mesma aba, em vez de abrir outra, e as opções **Abrir referência** / **Mostrar referência** trazem o outro projeto para o primeiro plano. ****Separar em janela**** abre a comparação em uma janela própria.

Uma comparação **salva** armazena o áudio da janela de referência, de modo que ela reabre sem o projeto de referência e ainda produz um delta depois que você altera a FFT ou as opções da ferramenta; o áudio de referência é reanalisado na grade deste lado.

Confie no Delta quando o emblema indicar **Alinhado** e a barra de notificação estiver em silêncio. Considere isso como um indicador quando as grades forem diferentes, os filtros forem diferentes ou as janelas mal se sobreporem: esses são os casos em que uma diferença pode ser resultado da configuração, e não do som.

## Por meio de um agente

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

A resposta inclui os resumos de ambos os lados, os dados de comparabilidade, o alinhamento relativo e o delta por família. `bOffset` desloca a referência no eixo relativo, exatamente como faz o **Fine-tune B**. B é somente para leitura: uma comparação nunca altera o áudio, a janela, os parâmetros ou as guias do projeto de referência.

Leia `mismatches` e `alignment.common` antes de identificar uma diferença. A última comparação bem-sucedida é armazenada no projeto de origem, portanto, `save_project` a grava e o aplicativo a reabre como uma aba de comparação. `open_project_window` abre uma referência em uma segunda janela quando você deseja acompanhar uma comparação em tempo real.

## Na linha de comando

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` limita ambos os lados à sua interseção no tempo absoluto, em vez de comparar no eixo relativo. `--save` grava o projeto proprietário com os instantâneos de referência adicionados; é assim que um lote deixa registrada uma comparação que o aplicativo pode reabrir.

Próximo: [Ouvir e dirigir usando o teclado](008_preview.md)
