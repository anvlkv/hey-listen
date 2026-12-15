---
slug: 006-annotations
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 006 — Guarde o que encontrar

**Resumindo.** Uma **anotação** é a sua observação, associada a um momento ou a um intervalo. Ela preserva o que você viu — os números e as configurações — para que uma alteração posterior na análise não possa sobrescrever suas evidências. As notas detectadas em um resultado de afinação ou melodia são **segmentos de nota**, não anotações; essas são as saídas do analisador, não o que você escreveu.

![Uma anotação selecionada, desenhada na barra e na linha do tempo](../assets/006-annotations.png)

## Marque um momento

1. Adicione um: o **+** na barra de Anotações, a opção **Adicionar uma anotação aqui** ao clicar com o botão direito na Linha do tempo, o **+** na barra de ferramentas da Linha do tempo (na cabeça de reprodução) ou o mesmo comando ao clicar com o botão direito em um gráfico.
2. Escreva em Markdown. A **primeira linha se torna o título**, para que o texto continue fácil de ler.
3. Pressione **Salvar** (ou `Cmd/Ctrl+Enter`). Escrever uma nota nunca move a janela nem o indicador de reprodução; você está gravando o que vê, não alterando a imagem.
4. Clique no título de uma anotação para **selecioná-la**. Ela fica destacada na barra lateral, na faixa de anotações da Linha do Tempo e em todos os gráficos baseados no tempo, de modo que um determinado momento pode ser localizado em qualquer lugar.

![Editando uma anotação existente no próprio local](../assets/006-editor.png)

Cada cartão contém o que está associado à anotação: a ferramenta (ou *Linha do Tempo*) e o tempo ou intervalo. Uma anotação com um intervalo pode ser analisada como uma janela com apenas um clique.

## Avançado — valores congelados, intervalos e o rastro

- **Valores congelados.** Uma anotação no gráfico armazena a leitura e as configurações que a geraram. Se você alterar a FFT ou executar o cálculo novamente mais tarde, o cartão mantém seu instantâneo; quando o valor em tempo real diferir, ele será exibido riscado ao lado do valor congelado, de modo que o desvio fique visível, em vez de passar despercebido.
- **Intervalos.** Arraste pelo canal de anotações da Linha do Tempo ou pelo canal de um gráfico para marcar um intervalo. Suas extremidades podem ser arrastadas; a função **Analisar** usa então esse intervalo como janela.
- **Analisar** move a janela de análise para a anotação quando você quiser; a navegação pela barra lateral nunca reajusta o enquadramento da análise.
- **Abrir o gráfico** seleciona a ferramenta da qual a anotação se originou.
- A opção **Abrir em janela separada** mantém uma nota longa ao lado dos gráficos enquanto você edita.
- **Próximo** / **Anterior**: percorra as notas em ordem cronológica.
- Ao recolher a barra, a barra de ferramentas mantém a contagem; **Excluir** remove a nota de todos os lugares de uma só vez.

| Chave | Será que |
| --- | --- |
| `N` | Adicionar uma anotação no cursor de reprodução |
| `Cmd/Ctrl+Shift+A` | Mostrar ou ocultar a barra de anotações |
| `Cmd/Ctrl+Enter` | Analise a anotação selecionada |
| `E` | Editar a anotação selecionada |
| `Cmd/Ctrl+Backspace` | Excluir a anotação selecionada |

## Por meio de um agente

As anotações são a parte de um projeto que um agente deve tratar como sendo **do usuário**; portanto, são escritas na forma de registros, e não como conversas:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

Na ponte, uma nova anotação captura uma imagem do gráfico em tempo real quando ele está aberto. No modo headless, `save_project` grava as anotações que você passa; é assim que um script deixa um projeto com suas descobertas anexadas.

`create_annotation`, `update_annotation`, `delete_annotation` e `set_selected_annotation` estão disponíveis apenas no aplicativo; a leitura (`list_annotations`, `get_annotation`) e a gravação de projetos inteiros funcionam no modo headless.

## Na linha de comando

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` recebe um array JSON de objetos de anotação — com a mesma estrutura que `--json` exibe — e `--to` grava uma cópia alterada em vez de editar no próprio arquivo, o que é uma prática segura em um script. Os valores fixos de uma anotação são mantidos, de modo que uma nota criada no aplicativo permanece legível apenas a partir do arquivo.

Próximo: [Comparar dois projetos](007_compare.md)
