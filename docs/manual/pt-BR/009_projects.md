---
slug: 009-projects
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 009 — Manter, desfazer e extrair os dados

**Resumindo.** Um projeto consiste em uma janela, uma fonte e uma área de trabalho, e um arquivo `.heyl` armazena tudo isso. A função “Desfazer” permite reverter as etapas anteriores das edições; as exportações transferem os dados em um formato que ainda indica sua origem.

![A barra de ferramentas: o nome do projeto e o indicador de que ele não foi salvo](../assets/009-project.png)

## Salve e volte uma etapa

1. **Salvar** (`Cmd/Ctrl+S`) salva o projeto; **Salvar como…** (`Shift+Cmd/Ctrl+S`) salva uma cópia. O nome na barra de ferramentas aparece com um ponto enquanto houver trabalho não salvo.
2. **Abrir projeto…** (`Cmd/Ctrl+O`), **Abrir recentes** ou abra o arquivo a partir do seu sistema operacional. **Novo projeto** (`Cmd/Ctrl+N`) inicia em branco; **Nova janela** (`Shift+Cmd/Ctrl+N`) inicia um segundo projeto independente.
3. As setas ao lado do nome do projeto permitem ir para o projeto anterior/próximo na mesma pasta (`Alt+Cmd/Ctrl+←/→`).
4. **Desfazer** (`Cmd/Ctrl+Z`) e **Refazer** (`Shift+Cmd/Ctrl+Z`) percorrem as edições do projeto. Dentro de um campo de texto, é aplicada a função de desfazer própria do campo.

Um arquivo `.heyl` contém a fonte (com seu modo de armazenamento), os gráficos do filtro e do sintetizador, os parâmetros compartilhados e as opções específicas de cada ferramenta, a janela de análise, suas anotações, as abas do Workbench e quaisquer comparações salvas — incluindo o áudio de referência necessário para essas comparações.

## Extraia os dados

**Uma análise.** O popover **Exportar** em qualquer aba do analisador e as mesmas ações no menu da aba:

![O menu de exportação por aba](../assets/009-export-menu.png)

- **Dados → JSON…** — um envelope autodescritivo: o que foi executado, em qual janela e com quais configurações.
- **Dados → CSV…** — uma matriz ampla, com um arquivo de metadados anexo (a caixa de seleção controla isso).
- **Gráfico → PNG…** — o gráfico exatamente como foi desenhado, com seu tema e nível de zoom.
- **Copiar CSV** — a mesma matriz para a área de transferência.
- **Exportar todas as análises abertas…** — um arquivo por ferramenta aberta, para uma pasta.

**O áudio da janela.** A guia **Exportar** da atividade salva a janela de análise como um arquivo.

![A trilha de exportação de áudio](../assets/009-export.png)

Escolha **Formato** (WAV, FLAC, AIFF), **Profundidade** (todas as profundidades suportadas pelo formato) e **Canais** (todos, uma mixagem mono ou um canal — com o filtro aplicado, as saídas do gráfico). **Aplicar o gráfico de filtro** processa a exportação por meio do seu filtro, independentemente do botão de filtro da Linha do Tempo. A exportação nunca altera a fonte, o botão ou a janela, e o último formato e profundidade selecionados são lembrados.

A exportação de dados também funciona sem a janela aberta; a imagem do gráfico e o áudio dependem do aplicativo.

## Avançado — versões, links e duas janelas

- **Arquivos mais antigos** são abertos normalmente e são atualizados ao serem abertos; a barra de ferramentas exibe `upgraded from vN` até você salvar, o que grava a versão atual.
- **Um link ausente** abre o projeto com uma linha do tempo vazia e uma caixa de diálogo para localizar o arquivo novamente; ao salvar um link não resolvido, o programa oferece a opção de incorporar o áudio que ainda está na memória.
- **Dois projetos ao mesmo tempo** são totalmente independentes: cada um tem seu próprio código-fonte, janela, abas e janelas pop-out. Uma ferramenta exibida em janela pop-out pertence ao projeto que a abriu.
- **A substituição da fonte** inicia um novo histórico de desfazer, pois as edições anteriores pertencem a um áudio que não existe mais.
- Ao encerrar um projeto com trabalho não salvo, é exibida uma mensagem de aviso.

| Chave | Será que |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Salvar / Salvar como |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Abrir projeto / Novo projeto |
| `Shift+Cmd/Ctrl+N` | Nova janela |
| `Alt+Cmd/Ctrl+←` / `→` | Projeto anterior / próximo na pasta |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | Desfazer / refazer |

## Por meio de um agente

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

Um **Salvar** interativo mantém as abas abertas e as comparações salvas. Um `save_project` sem janela grava o que você passar: a fonte e seu armazenamento, a configuração, as anotações e as abas a serem restauradas — não há layout para gravar sem uma janela.

## Na linha de comando

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

A CLI grava no mesmo contêiner que o aplicativo lê, e `migrate` atualiza um arquivo no local (de forma incremental, atômica e com backup, a menos que seja `--no-backup`). Um lote pode, portanto, compilar projetos, analisá-los e entregá-los a uma pessoa para que ela os abra.

Próximo: [Alterar a aparência, atualizar, ler o log](010_appearance_and_log.md)
