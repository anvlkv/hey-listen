---
slug: 001-shell
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 001 — Navegue pela janela

**Resumindo.** Uma gravação, uma tela. As regiões permanecem no lugar, de modo que você as aprende uma vez e depois vai direto para a parte de que precisa. Apenas o Workbench é organizado em abas.

![A janela inteira, com o espectrograma da janela emoldurada aberta](../assets/001-shell.png)

## Leia a janela, região por região

1. **Barra de ferramentas** (parte superior). O nome do projeto e suas setas anterior/próximo, os parâmetros de análise compartilhados, a pré-visualização da saída (ganho, nível, dispositivo), Aparência, MCP e o botão de ativação/desativação das Anotações.
2. **Barra de atividades** (extrema esquerda). Uma aba por seção do analisador — *Domínio do tempo*, *Espectral*, *Tom/melodia*, *Ritmo/tempo*, *Intensidade sonora*, *Percepção* — e, em seguida, *Gráficos*. **Fontes** e **Exportar** estão fixadas na parte inferior.
3. **Barra lateral**. O conteúdo da atividade selecionada: entradas de ferramentas pesquisáveis, os editores de gráficos, os controles de código-fonte ou a exportação de áudio.
4. **Workbench** (centro). A área maior. Analisadores e editores de gráficos abrem aqui como abas, e somente aqui.
5. **Anotações** (à direita). As notas contidas neste projeto. Recolha-as na barra de ferramentas.
6. **Linha do tempo** (parte inferior). A forma de onda, a janela de análise e o controle de reprodução. Ela permanece aberta desde o início, com um espaço reservado até que uma fonte seja carregada.

Ao selecionar a aba da barra de atividades que já está em exibição, a barra lateral **é recolhida** e sua largura é destinada ao Workbench. “Fontes” e “Exportar” são visualizações da barra lateral, não regiões separadas: elas ficam onde ficaria a lista do analisador.

Se tiver que lembrar apenas uma coisa: a **janela de análise** na Linha do Tempo determina o que cada ferramenta aberta mede. [Formule a pergunta na Linha do Tempo](003_timeline.md) trata da escolha de uma delas.

## Avançado — layout e teclas

- Arraste as divisórias para redimensionar. Cada região mantém um tamanho mínimo, de modo que a Linha do Tempo nunca pode ser arrastada para fora completamente.
- Reabra, reordene, divida, junte ou separe uma aba da sua barra de abas. Um analisador separado continua sendo a mesma visualização do mesmo projeto.
- **A guia “n”** no canto superior direito do Workbench lista todas as abas e permite pesquisá-las, o que é mais prático do que procurar um título truncado.
- Clique com o botão direito do mouse em uma aba para acessar suas ações: *Comparar com…*, *Abrir em janela separada*, as exportações e *Fechar aba*.
- Um pequeno ponto em uma aba de atividade significa que a pesquisa atual tem resultados em uma seção que você não está visualizando.

| Chave | Faz |
| --- | --- |
| `F6` / `Shift+F6` | Mude o foco para a região seguinte/anterior |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Próxima / anterior guia do Workbench |
| `Cmd/Ctrl+1` … `9` | Ative essa aba do Workbench |
| `Cmd/Ctrl+K` | Paleta de comandos: execute qualquer comando ou abra qualquer ferramenta |
| `?` | Atalhos de teclado, incluindo as teclas fixas do menu nativo |
| `Cmd/Ctrl+Shift+F` | Foque na caixa de pesquisa da barra lateral |

## Com um agente

Um agente se conecta por meio do Model Context Protocol (MCP) ou opera a partir da barra de bate-papo dentro do aplicativo. Abra **AI** na barra de ferramentas e escolha um dos três estados: **Desativado**, **MCP** ou **Agente**. **MCP** exibe o endpoint ativo e o JSON `mcpServers` copiável; direcione seu cliente para `heylisten-mcp` (a ponte para o aplicativo em execução) ou para `hey-listen-cli --mcp` (um servidor sem interface gráfica, sem janela). **Siga esta janela** determina se uma sessão conectada por ponte controla esta janela: quando ativada, a interface do usuário rastreia todas as chamadas; quando desativada, a sessão é executada de forma independente e nunca interage com o projeto carregado. **Agente** ativa o agente integrado — suas configurações, as barras **Chat** e **Histórico** e a área de teste do espaço de trabalho — conforme abordado em [016](016_agent.md).

Um agente visualiza o mesmo projeto, não uma cópia dele. `get_state` informa a fonte, a janela de análise, os parâmetros compartilhados, as ferramentas abertas, bem como o nome e o caminho do projeto, para que ele possa se orientar antes de alterar qualquer coisa.

`open_tool` abre ou focaliza uma aba. Na ponte, ele também pode **dividir** o Workbench, de modo que vários resultados possam ser visualizados lado a lado, em vez de empilhados:

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` fecha uma janela; `list_projects` e `open_project_window` funcionam entre janelas.

## A partir da linha de comando

Não há janela sem interface gráfica, portanto não há layout a ser controlado. Utilize a CLI para localizar nomes e automatizar tarefas em arquivos:

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Um projeto criado com `--open-tool` restaura essas abas quando o aplicativo abre o arquivo, o que é o mais próximo que um script chega de configurar o Workbench.

Próximo: [Abrir, gravar ou sintetizar uma fonte](002_sources.md)
