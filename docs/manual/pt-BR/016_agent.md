---
slug: 016-agent
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 016 — Trabalhe com o agente integrado

**Em resumo.** O agente integrado é um colaborador dentro da janela: selecione **Agente** no botão **IA** da barra de ferramentas, configure um provedor e um modelo e converse enquanto o agente abre ferramentas, executa análises, cria gráficos de análise e exporta — dentro de uma pasta de sua escolha e nada fora dela.

![A barra de bate-papo: uma solicitação do usuário, uma linha compacta de ferramentas e a resposta do agente](../assets/016-chat.png)

## Inicie um bate-papo

1. Abra **IA** na barra de ferramentas e selecione **Agente** no botão (**Desligado** · **MCP** · **Agente**). O pop-up agora exibe as configurações do agente.
2. Selecione um **Provedor**, escolha um **Modelo** (ou digite um ID de modelo caso o provedor não tenha nenhuma lista disponível) e **Salve** uma chave de API. A chave é enviada ao Stronghold e nunca mais é exibida; a linha de status indica se uma chave foi salva.
3. Escolha uma pasta **Área de Trabalho**. Ela é a área de teste do agente: todos os arquivos que ele ler ou gravar devem ser processados dentro dela e, até que uma seja escolhida, as ferramentas de arquivo não funcionarão.
4. Abra **Bate-papo** na barra de atividades. Digite uma solicitação e pressione `Enter` (`Shift+Enter` para uma nova linha). O agente transmite seu raciocínio, executa ferramentas como linhas compactas e responde na transcrição.
5. Verifique o resultado: uma linha de ferramenta se expande para exibir seus argumentos e resultado, um resultado de análise é renderizado no mesmo gráfico que o aplicativo utiliza, e o cabeçalho mostra o contexto ainda restante. Utilize a seta para trás à frente do título do chat para acessar o **Histórico**, onde cada conversa anterior é identificada pelo nome de seu projeto.

![A janela pop-up de IA no modo Agente: provedor, modelo, chave, espaço de trabalho e cooperação](../assets/016-settings.png)

![Histórico: conversas anteriores, cada uma com o nome do respectivo projeto](../assets/016-history.png)

## Avançado — opções e teclas

| Controle | Isso |
| --- | --- |
| **Modelo** (compositor) | Altere o modelo para a próxima rodada sem sair do chat. |
| **Pensamento** (compositor) | Defina o nível de esforço de raciocínio que o modelo suporta — **Desativado**, **Baixo**, **Médio**, **Alto** ou os níveis adicionais que o modelo oferece. |
| **Parar** | Encerra a execução e interrompe qualquer ferramenta que ainda esteja em processamento. As mensagens na fila são enviadas assim que a execução for encerrada. |
| **Enviar durante a execução** | Sua mensagem é anexada e colocada na fila; ela será enviada quando a execução atual for concluída. Você pode continuar digitando enquanto isso. |
| **Contexto** | Saldo restante de tokens para a conversa, exibido em contagens compactas (`1.5k`, `1.5m`). |
| **Área de trabalho** | A única pasta que o agente pode acessar. Altere-a no pop-up de IA. |
| **Cooperação (MCP)** | Exibe um endpoint MCP de ferramenta única (`delegate_task`) ao lado do servidor principal; veja abaixo. |
| **Siga esta janela** | O Off é executado silenciosamente: as ferramentas alteram o projeto sem mudar a visualização. |

O agente utiliza a mesma interface de ferramentas que o servidor MCP, incluindo o **gráfico de análise** e os nós **Rhai**: ele pode criar um gráfico, executá-lo e ler cada resultado. Os resultados de suas ferramentas são reduzidos por padrão com o modo “ponto de interesse”, de modo que picos, vales, transições e os quadros mais ricos e mais monótonos permanecem em um resultado extenso.

## Com um agente

Um cliente externo pode atribuir uma tarefa a este agente integrado por meio do **modo cooperativo**. Ative o **modo cooperativo** nas configurações do agente; o pop-up exibe o endpoint (porta padrão `47101`) e uma configuração de cliente que pode ser copiada. O endpoint atende exatamente a uma ferramenta:

```text
delegate_task { task: "Find the loop and compare it with reference.heyl",
                project: "song", workingDirectory: "/abs/projects" }
```

- `project` é um rótulo da janela ou nome de exibição (padrão: o projeto em foco).
- `workingDirectory` é a raiz da sandbox para essa execução (padrão: o espaço de trabalho configurado); ela substitui o espaço de trabalho apenas para esta chamada.
- A chamada cria uma nova sessão, executa o mesmo ciclo e aguarda o resultado. O chamador recebe um resultado compacto — `sessionId`, `status`, um `output` final com comprimento limitado, `usage` e o projeto e diretório resolvidos — e não a transcrição completa.
- A execução permanece visível no aplicativo: ela é transmitida em tempo real no **Chat** e fica registrada no **Histórico** em uma nova sessão, e o botão **Parar** a cancela como qualquer outra execução.

Conecte um cliente MCP externo por meio da ponte:

```sh
heylisten-mcp --coop
```

A superfície completa do MCP que o agente controla é a referência do agente: [Controlando o mecanismo de análise](audio-analysis/SKILL.md), [Servidor MCP](audio-analysis/mcp.md) e [Gráficos de análise](audio-analysis/analysis-graphs.md).

## A partir da linha de comando

O agente integrado reside no aplicativo, portanto seu ciclo não possui entrada na CLI; um script delega tarefas a ele por meio do endpoint cooperativo (`heylisten-mcp --coop`) ou utiliza o mecanismo de processamento em lote diretamente:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
```

## Onde isso se encaixa

O botão e os trilhos fazem parte da [janela](001_shell.md); o que o agente mede são [os analisadores](005_analyzers.md) e [os gráficos de análise](014_analysis-graphs.md). Para um caso prático, ele pode ser executado de ponta a ponta; consulte [Análise avançada](015_advanced_analysis.md).

Voltar ao [índice do manual](README.md)
