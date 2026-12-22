---
slug: 011-errors
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 011 — Quando algo dá errado

**Em resumo.** Hey Listen informa sobre uma falha exatamente onde ela ocorreu e mantém o restante da janela utilizável. Nada fica parcialmente carregado: um arquivo que não abre deixa uma Linha do Tempo vazia e uma mensagem, e não um silêncio que se assemelha a uma gravação sem som.

![Um arquivo que não pôde ser decodificado](../assets/011-error.png)

## Leia a mensagem no local em que ela aparece

1. Leia a mensagem no local em que ela apareceu — na barra de ferramentas, na coluna “Fontes”, na guia “Analisador” ou no editor de gráficos.
2. Corrija a causa e tente novamente. A maioria dos erros é eliminada na próxima ação bem-sucedida.
3. Se uma edição deu errado, desfaça-a. Se toda uma sessão deu errado, reabra o `.heyl` salvo — um arquivo é um ponto de partida repetível.

A regra é uma mensagem por área: uma fonte com falha não escurece também um analisador, e uma execução de analisador com falha não fecha sua aba. Dessa forma, a mensagem que o senhor vê identifica exatamente o que precisa ser corrigido.

## Avançado — cada mensagem e seu significado

| O que você vê | O que isso significa |
| --- | --- |
| Um erro na barra de ferramentas, linha do tempo vazia, `Source failed — see Sources` | Não foi possível analisar ou decodificar o arquivo. Nada dele foi mantido. |
| Um erro dentro de uma aba do analisador | Essa execução falhou. A aba permanece aberta; ajuste a janela ou as opções e execute novamente. |
| Erro no gráfico; o gráfico anterior foi mantido | O gráfico foi rejeitado. Seu estado (aplicado/ignorada) permanece inalterado até que o senhor o corrija. |
| Um aviso sobre o gráfico: *A saída não está conectada* | O gráfico não produz nenhuma saída, portanto não há nada para ouvir ou medir. |
| Uma renderização com falha | O editor de gráficos ou a barra “Fontes” informa isso; a opção **Renderizar** fica disponível novamente. |
| Um banner sobre o dispositivo de saída | O dispositivo desapareceu ou está ocupado. A mensagem desaparece quando o dispositivo estiver disponível novamente. |
| Uma pré-visualização que não inicia | A barra de ferramentas informa a falha; ao tentar novamente, a mensagem é removida assim que a reprodução funcionar. |
| Um projeto que não abre | A barra de ferramentas informa isso. Um *link ausente* é diferente: o projeto abre sem o áudio. |
| Uma linha de ferramentas marcada como com falha no Chat | A chamada do agente falhou; a linha mostra o erro e a execução pode continuar ou ser interrompida com **Parar**. |

O log do aplicativo registra as mesmas falhas com carimbos de data e hora. *Ajuda → Mostrar Log…* o abre; *Abrir Pasta de Log* revela o arquivo. Uma análise lenta também aparece ali, com repetições enquanto ainda estiver em execução, o que permite distinguir entre “ainda em funcionamento” e “travado”.

## Com um agente

Uma chamada com falha retorna como um erro, não como um resultado vazio; portanto, um agente deve relatar a falha em vez de especular sobre zeros:

- Um caminho inválido ou um arquivo indecodificável resulta em falha `open_audio_file`.
- Uma ferramenta ou tecla de opção desconhecida faz com que a chamada falhe, em vez de ser ignorada (as teclas de opção são validadas em relação ao catálogo).
- `compare_analysis` retorna os fatos de comparabilidade mesmo quando a diferença é limitada; leia `mismatches` e `alignment.common` antes de alegar uma diferença.

No modo headless, não há barra de ferramentas: o erro é a resposta. Na ponte, a janela também o exibe, para que você possa ver o que o agente vê. Na barra de bate-papo do agente integrado, uma chamada com falha aparece na linha de ferramentas, e **Parar** encerra a execução e qualquer cálculo ainda em andamento; as mensagens na fila são enviadas assim que a execução cancelada terminar.

## A partir da linha de comando

A CLI grava uma linha JSON por resultado, e um arquivo ou ferramenta com falha é relatado nessa linha, em vez de interromper o lote:

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Códigos de saída:

- `0` — todos os arquivos e ferramentas foram executados com sucesso.
- `1` — pelo menos uma falha ocorreu, ou a saída não pôde ser gravada.
- `2` — um erro de uso (um argumento inválido, uma opção desconhecida, um `--filter` inutilizável).

Sem `--fail-fast`, um arquivo com erro não oculta os resultados corretos ao seu lado.

Próximo: [Faça uma análise, de ponta a ponta](012_tutorial.md)
