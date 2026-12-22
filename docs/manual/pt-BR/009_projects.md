---
slug: 009-projects
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 009 — Manter, desfazer e exportar os dados

**Em resumo.** Um projeto consiste em uma janela, uma fonte, uma área de trabalho e um arquivo `.heyl` que armazena tudo isso. É possível desfazer as etapas anteriores das edições; as exportações mantêm as informações de origem em um formato que ainda indica de onde elas vieram.

![A barra de ferramentas: o nome do projeto e seu marcador de alterações não salvas](../assets/009-project.png)

## Salve e volte atrás

1. **Salvar** (`Cmd/Ctrl+S`) grava o projeto; **Salvar como…** (`Shift+Cmd/Ctrl+S`) grava uma cópia. O nome na barra de ferramentas exibe um ponto enquanto houver trabalho não salvo.
2. **Abrir Projeto…** (`Cmd/Ctrl+O`), **Abrir Recentes** ou abra o arquivo a partir do seu sistema operacional. **Novo Projeto** (`Cmd/Ctrl+N`) inicia vazio; **Nova Janela** (`Shift+Cmd/Ctrl+N`) inicia um segundo projeto independente.
3. As setas ao lado do nome do projeto permitem avançar para o projeto anterior ou seguinte na mesma pasta (`Alt+Cmd/Ctrl+←/→`).
4. **Desfazer** (`Cmd/Ctrl+Z`) e **Refazer** (`Shift+Cmd/Ctrl+Z`) percorrem as edições do projeto. Dentro de um campo de texto, aplica-se, em vez disso, a função de desfazer própria do campo.

Um arquivo `.heyl` contém a fonte (com seu modo de armazenamento), os gráficos de filtro e síntese, os parâmetros compartilhados e as opções específicas de cada ferramenta, a janela de análise, suas anotações, as abas do Workbench e quaisquer comparações salvas — incluindo o áudio de referência necessário para essas comparações.

## Exporte os dados

**Uma análise.** O pop-up **Exportar** em qualquer guia do analisador e as mesmas ações no menu da guia:

![O menu de exportação por aba](../assets/009-export-menu.png)

- **Dados → JSON…** — um envelope autodescritivo: o que foi executado, em qual janela e com quais configurações.
- **Dados → CSV…** — uma matriz ampla, com um anexo de metadados (a caixa de seleção controla isso).
- **Gráfico → PNG…** — o gráfico exatamente como foi desenhado, com seu tema e zoom.
- **Copiar CSV** — a mesma matriz para a área de transferência.
- **Exporte todas as análises abertas…** — um arquivo por ferramenta aberta, para uma pasta.

**O áudio da janela.** A guia de atividade **Exportar** salva a janela de análise como um arquivo.

![A barra de exportação de áudio](../assets/009-export.png)

Escolha **Formato** (WAV, FLAC, AIFF), **Profundidade** (todas as profundidades suportadas pelo formato) e **Canais** (todos, uma mixagem mono ou um canal — com o filtro aplicado, as saídas do gráfico). **Aplicar o gráfico de filtro** processa a exportação por meio do seu filtro, independentemente do seletor de filtro da Linha do Tempo. A exportação nunca altera a fonte, o seletor ou a janela, e seu último formato e profundidade são lembrados.

A exportação de dados também funciona sem uma janela; a imagem do gráfico e o áudio requerem o aplicativo.

## Avançado — versões, links e duas janelas

- **Arquivos mais antigos** abrem normalmente e são atualizados ao serem abertos; a barra de ferramentas exibe `upgraded from vN` até que você salve, o que grava a versão atual.
- **Um link ausente** abre o projeto com uma Linha do Tempo vazia e uma caixa de diálogo para localizar o arquivo novamente; ao salvar um link não resolvível, é oferecida a opção de incorporar o áudio que ainda está na memória.
- **Dois projetos ao mesmo tempo** são totalmente independentes: possuem sua própria fonte, janela, abas e janelas pop-out. Uma ferramenta exibida em janela pop-out pertence ao projeto que a abriu.
- **A substituição da fonte** inicia um novo histórico de desfazer, pois as edições antigas pertencem a um áudio que não está mais presente.
- Ao fechar um projeto com trabalho não salvo, o sistema solicita confirmação primeiro.

| Chave | Faz |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Salvar / Salvar como |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Abrir Projeto / Novo Projeto |
| `Shift+Cmd/Ctrl+N` | Nova janela |
| `Alt+Cmd/Ctrl+←` / `→` | Projeto anterior / próximo na pasta |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | Desfazer / refazer |

## Com um agente

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

Um **Salvar** interativo mantém as abas abertas e as comparações salvas. Um `save_project` sem interface gráfica grava o que o usuário passa: a fonte e seu armazenamento, a configuração, as anotações e as abas a serem restauradas — não há layout a ser gravado sem uma janela.

## A partir da linha de comando

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

A CLI grava no mesmo contêiner que o aplicativo lê, e `migrate` atualiza um arquivo no local (de forma incremental, atômica e com backup, a menos que `--no-backup`). Um lote pode, portanto, compilar projetos, analisá-los e entregá-los a uma pessoa para que ela os abra.

Próximo: [Altere a aparência, atualize, leia o log](010_appearance_and_log.md)
