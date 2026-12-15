---
slug: 001-shell
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 001 — Aprenda a navegar pela janela

**Resumindo.** Uma gravação, uma tela. As regiões permanecem no lugar, então você as aprende uma vez e depois vai direto para a parte que precisa. Apenas o Workbench é organizado em abas.

![A janela inteira, com o espectrograma da janela emoldurada aberto](../assets/001-shell.png)

## Leia a janela, região por região

1. **Barra de ferramentas** (parte superior). O nome do projeto e as setas para o anterior/próximo, os parâmetros de análise compartilhados, a visualização da saída (ganho, nível, dispositivo), Aparência, MCP e o botão para ativar/desativar Anotações.
2. **Barra de atividades** (na extrema esquerda). Uma aba para cada seção do analisador — *Domínio do tempo*, *Espectral*, *Tom/melodia*, *Ritmo/tempo*, *Intensidade sonora*, *Percepção* — e, em seguida, *Gráficos*. **Fontes** e **Exportar** estão fixadas na parte inferior.
3. **Barra lateral**. O conteúdo da atividade selecionada: entradas pesquisáveis da ferramenta, os editores de gráficos, os controles de código-fonte ou a exportação de áudio.
4. **Área de Trabalho** (ao centro). A área maior. Os analisadores e editores de gráficos são abertos aqui como abas, e somente aqui.
5. **Anotações** (à direita). As notas associadas a este projeto. É possível ocultá-las na barra de ferramentas.
6. **Linha do tempo** (parte inferior). A forma de onda, a janela de análise e o transporte. Ela permanece aberta desde o início, com um marcador de posição até que uma fonte seja carregada.

Ao selecionar a aba da barra de atividades que já está sendo exibida, a barra lateral é **minimizada** e sua largura é transferida para a área de trabalho. “Fontes” e “Exportar” são visualizações da barra lateral, não regiões separadas: elas ficam no local onde ficaria a lista do analisador.

Se você tiver que lembrar apenas uma coisa: a **janela de análise** na Linha do Tempo determina o que cada ferramenta aberta mede. [Definir a questão na Linha do Tempo](003_timeline.md) trata justamente de escolher uma.

## Avançado — layout e teclas

- Arraste as divisórias para ajustar o tamanho. Cada região mantém um tamanho mínimo, de modo que a Linha do Tempo nunca pode ser removida totalmente.
- Reabra, reordene, divida, junte ou separe uma aba da barra de abas. Um analisador separado continua sendo a mesma visualização do mesmo projeto.
- **Guias (n)**, no canto superior direito do Workbench, lista todas as guias e faz uma busca nelas, o que é muito melhor do que ficar procurando um título truncado.
- Clique com o botão direito do mouse em uma aba para acessar suas opções: *Comparar com…*, *Abrir em janela separada*, as opções de exportação e *Fechar aba*.
- Um pequeno ponto na aba de atividades significa que a pesquisa atual encontrou resultados em uma seção que você não está visualizando.

| Chave | Será que |
| --- | --- |
| `F6` / `Shift+F6` | Mudar o foco para a região seguinte / anterior |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Próxima / anterior: guia “Workbench” |
| `Cmd/Ctrl+1` … `9` | Ative a guia “Workbench” |
| `Cmd/Ctrl+K` | Paleta de comandos: execute qualquer comando ou abra qualquer ferramenta |
| `?` | Atalhos de teclado, incluindo as teclas fixas do menu nativo |
| `Cmd/Ctrl+Shift+F` | Selecionar a caixa de pesquisa da barra lateral |

## Por meio de um agente

Um agente se conecta por meio do Protocolo de Contexto de Modelo (MCP). Abra o **MCP** na barra de ferramentas e ative-o (**Enabled**); o popover exibe o endpoint ativo e exibe o JSON `mcpServers`. Direcione seu cliente para `heylisten-mcp` (a ponte para o aplicativo em execução) ou para `hey-listen-cli --mcp` (um servidor sem interface gráfica, sem janela). A opção **Seguir ações do agente** determina se uma sessão conectada controla esta janela: quando ativada, a interface do usuário rastreia todas as chamadas; quando desativada, a sessão é executada de forma independente e nunca interage com o projeto carregado.

Um agente visualiza o mesmo projeto, e não uma cópia dele. O `get_state` informa a fonte, a janela de análise, os parâmetros compartilhados, as ferramentas abertas, bem como o nome e o caminho do projeto, para que ele possa se orientar antes de fazer qualquer alteração.

`open_tool` abre ou seleciona uma aba. Na ponte, também permite **dividir** o Workbench, de modo que vários resultados possam ser visualizados lado a lado, em vez de empilhados:

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` fecha uma janela; `list_projects` e `open_project_window` funcionam em todas as janelas.

## Na linha de comando

Não há janela no modo sem interface gráfica, portanto, não há layout para ser controlado. Use a CLI para localizar nomes e automatizar tarefas em arquivos:

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Um projeto criado com `--open-tool` restaura essas guias quando o aplicativo abre o arquivo, o que é o mais próximo que um script chega de configurar o Workbench.

Próximo: [Abrir, gravar ou sintetizar uma fonte](002_sources.md)
