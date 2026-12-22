---
slug: 006-annotations
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 006 — Mantenha o que você encontrar

**Em resumo.** Uma **anotação** é a sua nota, associada a um momento ou a um intervalo. Ela preserva o que o senhor observou — os números e as configurações — para que uma alteração posterior na análise não possa reescrever suas evidências. As notas detectadas em um resultado de afinação ou melodia são **segmentos de nota**, não anotações; esses são os resultados do analisador, não o que o senhor escreveu.

![Uma anotação selecionada, desenhada na trilha e na Linha do Tempo](../assets/006-annotations.png)

## Marque um momento

1. Adicione um: o **+** na barra de Anotações, **Adicione uma anotação aqui** ao clicar com o botão direito na Linha do Tempo, o **+** na barra de ferramentas da Linha do Tempo (na cabeça de reprodução) ou o mesmo comando ao clicar com o botão direito em um gráfico.
2. Escreva em Markdown. A **primeira linha se torna o título**, para que o texto permaneça fácil de ler.
3. Pressione **Salvar** (ou `Cmd/Ctrl+Enter`). Escrever uma nota nunca move a janela nem o cursor de reprodução; o senhor está registrando o que vê, não alterando-o.
4. Clique no título de uma anotação para **selecioná-la**. Ela fica destacada na barra lateral, na faixa de anotações da Linha do Tempo e em todos os gráficos baseados no tempo, de modo que um determinado momento possa ser localizado em qualquer lugar.

![Editando uma anotação existente no local](../assets/006-editor.png)

Cada cartão contém a informação à qual a nota está vinculada: a ferramenta (ou *Linha do Tempo*) e o tempo ou intervalo. Uma anotação com um intervalo pode ser analisada como uma janela com um único clique.

## Avançado — valores congelados, intervalos e o rastro

- **Valores congelados.** Uma anotação no gráfico armazena a leitura e as configurações que a produziram. Altere a FFT ou execute novamente mais tarde, e o cartão manterá seu instantâneo; quando o valor em tempo real diferir, ele será exibido riscado ao lado do valor congelado, de modo que o desvio fique visível, em vez de passar despercebido.
- **Intervalos.** Arraste pela faixa de anotações da Linha do Tempo, ou pela faixa de um gráfico, para marcar um intervalo. Suas bordas são arrastáveis; o **Analyze** então utiliza esse intervalo como janela.
- **Analisar** move a janela de análise para a anotação quando o senhor decidir; navegar pela barra lateral nunca reestrutura a análise.
- **Abrir o gráfico** direciona a ferramenta de onde a anotação se originou.
- A opção **Abrir em janela separada** mantém uma nota longa ao lado dos gráficos enquanto o(a) senhor(a) edita.
- **Próximo** / **Anterior**: navegue pelas notas em ordem cronológica.
- Recolha a barra lateral e a barra de ferramentas manterá uma contagem; **Excluir** remove a nota de todos os lugares de uma só vez.

| Chave | Faz |
| --- | --- |
| `N` | Adicione uma anotação no cursor de reprodução |
| `Cmd/Ctrl+Shift+A` | Mostrar ou ocultar a barra de Anotações |
| `Cmd/Ctrl+Enter` | Analise a anotação selecionada |
| `E` | Edite a anotação selecionada |
| `Cmd/Ctrl+Backspace` | Exclua a anotação selecionada |

## Com um agente

As anotações são a parte de um projeto que um agente deve tratar como **do usuário**; portanto, elas são escritas como registros, e não como bate-papo:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

Na ponte, uma nova anotação captura um instantâneo do gráfico em tempo real quando esse gráfico estiver aberto. Sem interface gráfica, `save_project` grava as anotações que o senhor passar, e é assim que um script deixa um projeto com suas descobertas anexadas.

`create_annotation`, `update_annotation`, `delete_annotation` e `set_selected_annotation` são exclusivos do aplicativo; a leitura (`list_annotations`, `get_annotation`) e a gravação de projetos inteiros funcionam no modo headless.

## A partir da linha de comando

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` recebe uma matriz JSON de objetos de anotação — o mesmo formato que `--json` imprime — e `--to` grava uma cópia alterada em vez de editar no local, o que é o hábito seguro em um script. Os valores congelados de uma anotação são mantidos, de modo que uma anotação feita no aplicativo permanece legível apenas a partir do arquivo.

Próximo: [Comparar dois projetos](007_compare.md)
