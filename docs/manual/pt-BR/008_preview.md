---
slug: 008-preview
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 008 — Ouça e dirija usando o teclado

**Resumindo.** Ouvir é a maneira de verificar uma interpretação. O reprodutor exibe a janela de análise, as partituras acompanham um indicador de reprodução compartilhado e o teclado define os limites da janela sem sair da gravação.

![O transporte, sob a forma de onda](../assets/008-transport.png)

## Jogue na janela

1. Pressione **Play** (ou `Space`) para reproduzir a janela de análise em loop. **Stop** mantém o cursor de reprodução onde está; o botão “Voltar ao início” retorna ao início.
2. Escolha o **dispositivo de saída** e o **ganho** na barra de ferramentas e observe o medidor de **nível**.
3. Se você mover a janela de análise durante a reprodução, a visualização será recarregada na nova região, em vez de continuar reproduzindo o áudio que você já não consegue mais ver.
4. Abra o menu pop-up de velocidade para alterar a taxa. Diminuir a velocidade altera o que você ouve, mas nunca o que é medido.

A escala é logarítmica, de modo que a metade e o dobro da velocidade parecem igualmente distantes do normal. Enquanto você ouve, o indicador de reprodução é desenhado em todos os gráficos baseados no tempo — forma de onda, espectrograma, trilha de afinação —, de modo que cada momento que você ouve é um momento que você pode interpretar.

## Avançado — loop, follow e ligações

- **Loop** (ativado por padrão) reproduz a janela continuamente; quando desativado, a reprodução para ao chegar ao fim.
- **“Seguir o indicador de reprodução”** faz a Linha do Tempo rolar para manter o indicador de reprodução visível.
- A leitura da posição é `playhead / source duration`, independentemente da janela.
- Uma pré-visualização que não inicia exibe o motivo na barra de ferramentas; ao tentar novamente, a mensagem é removida assim que a reprodução funcionar.

| Chave | Será que |
| --- | --- |
| `Space` / `Shift+Space` | Reproduzir ou pausar/parar |
| `L` | Executar em loop a janela |
| `←` / `→` | Buscar (1% da extensão visível); `Shift` por dez etapas |
| `Alt+←` / `Alt+→` | Pesquisar por um quadro amostral |
| `Home` / `End` | Posicionar o cursor no início / no fim |
| `F` | Siga o indicador de reprodução |
| `?` | Atalhos de teclado |

![A janela “Atalhos de teclado”: cada comando, sua combinação padrão e atual](../assets/008-shortcuts.png)

**Altere suas combinações de teclas.** A janela lista todos os comandos por categoria com sua combinação atual, além das teclas fixas do menu nativo (Novo, Abrir, Salvar, Salvar como, Nova janela, Sair). Procure um comando e, em seguida, registre uma nova combinação de teclas: `Escape` cancela, apenas `Backspace` desativa a combinação, e uma combinação já utilizada por outro comando em um escopo sobreposto é recusada, em vez de ser subtraída silenciosamente. **Redefinir tudo** restaura os padrões. Uma nova combinação entra em vigor imediatamente.

Digitar em um campo de pesquisa nunca aciona um atalho.

## Por meio de um agente

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` usa por padrão a janela de análise atual e a reproduz em loop, para que um agente possa indicar o momento que está descrevendo e permitir que você o ouça. A reprodução requer o aplicativo: no modo headless, não há dispositivo de saída para reproduzir o áudio.

## Na linha de comando

A CLI não possui reprodução nem dispositivo de saída — por padrão: uma execução em lote não deve depender de um alto-falante. Para verificar um intervalo auditivamente, reproduza-o no aplicativo ou em qualquer reprodutor. Para verificá-lo numericamente, execute os analisadores nessa janela (`--start`/`--end` ou uma lista `--windows`). Consulte [Medir o conteúdo da janela](005_analyzers.md).

Próximo: [Manter, desfazer e excluir os dados](009_projects.md)
