---
slug: 011-errors
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 011 — Quando algo dá errado

**Resumindo.** O Hey Listen informa onde ocorreu a falha e mantém o restante da janela funcional. Nada fica parcialmente carregado: um arquivo que não abre exibe uma linha do tempo vazia e uma mensagem, e não um silêncio que parece uma gravação sem som.

![Um arquivo que não pôde ser decodificado](../assets/011-error.png)

## Leia a mensagem no local em que ela aparece

1. Leia a mensagem no local em que ela apareceu — na barra de ferramentas, na coluna “Fontes”, na guia “Analisador” ou no editor de gráficos.
2. Corrija a causa e tente novamente. A maioria dos erros é resolvida na próxima ação bem-sucedida.
3. Se uma edição não deu certo, desfaça-a. Se toda a sessão não deu certo, reabra o arquivo salvo `.heyl` — um arquivo é um ponto de partida que pode ser repetido.

A regra é uma mensagem por interface: uma fonte com falha não escurece o analisador, e uma execução do analisador com falha não fecha sua aba. Dessa forma, a mensagem exibida identifica exatamente o que precisa ser corrigido.

## Avançado — cada mensagem, o que ela significa

| O que você vê | O que isso significa |
| --- | --- |
| Erro na barra de ferramentas, linha do tempo vazia, `Source failed — see Sources` | Não foi possível analisar nem decodificar o arquivo. Nada dele foi preservado. |
| Um erro na aba de um analisador | Essa execução falhou. A aba permanece aberta; ajuste a janela ou as opções e execute novamente. |
| Erro no gráfico; o gráfico anterior foi mantido | O gráfico foi rejeitado. Seu status (aplicado/ignorada) permanece inalterado até que você o corrija. |
| Aviso sobre o gráfico: *A saída não está conectada* | O gráfico não gera nenhum sinal de saída, portanto, não há nada para ouvir ou medir. |
| Uma renderização com falha | O editor de gráficos ou a barra “Fontes” indica isso; a opção **Renderizar** fica disponível novamente. |
| Um banner sobre o dispositivo de saída | O dispositivo desapareceu ou está ocupado. A mensagem desaparece quando o dispositivo estiver disponível novamente. |
| Uma pré-visualização que não inicia | A barra de ferramentas exibe essa mensagem; ao tentar novamente, a mensagem desaparece assim que a reprodução funcionar. |
| Um projeto que não abre | A barra de ferramentas exibe essa mensagem. Um *link ausente* é diferente: o projeto abre sem o áudio. |

O log do aplicativo registra as mesmas falhas com registros de data e hora. *Ajuda → Mostrar Log…* abre o log; *Abrir Pasta do Log* exibe o arquivo. Uma análise lenta também aparece ali, com repetições enquanto ainda estiver em execução, e é assim que você distingue entre “ainda em execução” e “travado”.

## Por meio de um agente

Uma chamada com falha é retornada como um erro, e não como um resultado vazio; portanto, o agente deve relatar a falha, em vez de interpretar os zeros:

- Um caminho inválido ou um arquivo que não pode ser decodificado resulta em falha `open_audio_file`.
- Uma ferramenta ou tecla de opção desconhecida faz com que a chamada seja rejeitada, em vez de ser ignorada (as teclas de opção são validadas em relação ao catálogo).
- `compare_analysis` retorna os dados de comparabilidade mesmo quando o delta é limitado; leia `mismatches` e `alignment.common` antes de alegar uma diferença.

No modo “Headless”, não há barra de ferramentas: o erro é a resposta. Na ponte, a janela também exibe isso, para que você possa ver o que o agente está vendo.

## Na linha de comando

A CLI grava uma linha JSON por resultado, e qualquer falha em um arquivo ou ferramenta é relatada nessa linha, em vez de interromper o lote:

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Códigos de saída:

- `0` — todos os arquivos e ferramentas foram processados com sucesso.
- `1` — pelo menos uma falha, ou não foi possível gravar a saída.
- `2` — um erro de uso (um argumento inválido, uma opção desconhecida, um `--filter` inválido).

Sem o `--fail-fast`, um arquivo ruim não esconde os bons resultados que estão ao lado dele.

Próximo: [Faça uma análise completa, do início ao fim](012_tutorial.md)
