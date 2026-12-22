---
slug: 008-preview
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 008 — Ouça e controle com o teclado

**Em resumo.** A audição é a forma de verificar uma interpretação. O controle de reprodução reproduz a janela de análise, os gráficos acompanham um indicador de reprodução compartilhado e o teclado delimita uma janela sem sair da gravação.

![O controle de reprodução, abaixo da forma de onda](../assets/008-transport.png)

## Reproduza a janela

1. Pressione **Reproduzir** (ou `Space`) para repetir a janela de análise. **Parar** mantém o cursor de reprodução onde está; o botão “Voltar ao início” retorna ao início.
2. Escolha o **dispositivo de saída** e o **ganho** na barra de ferramentas e observe o medidor de **nível**.
3. Mova a janela de análise enquanto ela estiver sendo reproduzida e a pré-visualização será recarregada na nova região, em vez de reproduzir áudio que você já não consegue ver.
4. Abra o popover de velocidade para alterar a taxa. Diminuir a velocidade altera o que você ouve, nunca o que é medido.

A escala é logarítmica, de modo que a velocidade pela metade e o dobro da velocidade parecem igualmente distantes do normal. Enquanto você ouve, o indicador de reprodução é desenhado em todos os gráficos baseados no tempo — forma de onda, espectrograma, trilha de tom — de modo que um momento que você ouve é um momento que você pode ler.

## Avançado — loop, follow e ligações

- **Loop** (ativado por padrão) reproduz a janela em loop; quando desativado, a reprodução para ao chegar ao fim.
- **“Siga o indicador de reprodução”** rola a linha do tempo para manter visível o indicador de reprodução em exibição.
- A indicação de posição é `playhead / source duration`, independente da janela.
- Uma pré-visualização que não inicia exibe o motivo na barra de ferramentas; ao tentar novamente, a mensagem é removida assim que a reprodução funcionar.

| Chave | Faz |
| --- | --- |
| `Space` / `Shift+Space` | Reproduzir ou pausar/parar |
| `L` | Repita a janela |
| `←` / `→` | Avançar (1% do intervalo visível); `Shift` para dez passos |
| `Alt+←` / `Alt+→` | Avançar um quadro de amostra |
| `Home` / `End` | Cursor de reprodução no início / no fim |
| `F` | Siga o cursor de reprodução |
| `?` | Atalhos de teclado |

![A janela “Atalhos de teclado”: cada comando, seu atalho padrão e atual](../assets/008-shortcuts.png)

**Altere suas atribuições de teclas.** A janela lista todos os comandos por categoria com sua combinação de teclas atual, além das teclas fixas do menu nativo (Novo, Abrir, Salvar, Salvar como, Nova janela, Sair). Procure um comando e, em seguida, registre uma nova combinação de teclas: `Escape` cancela, um simples `Backspace` desativa a combinação, e uma combinação já utilizada por outro comando em um escopo sobreposto é recusada, em vez de ser sub-repticiamente substituída. **Redefinir tudo** restaura os padrões. Uma nova combinação entra em vigor imediatamente.

Digitar em um campo de pesquisa nunca aciona um atalho.

## Com um agente

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` define como padrão a janela de análise atual e a reproduz em loop, para que um agente possa apontar para o momento que está descrevendo e permitir que o senhor o ouça. A reprodução requer o aplicativo: no modo headless, não há dispositivo de saída para a reprodução.

## A partir da linha de comando

A CLI não possui reprodução nem dispositivo de saída — por padrão: uma execução em lote não deve depender de um alto-falante. Para verificar um trecho de ouvido, reproduza-o no aplicativo ou em qualquer reprodutor. Para verificá-lo por número, execute os analisadores nessa janela (`--start`/`--end` ou uma lista `--windows`). Consulte [Medir o conteúdo da janela](005_analyzers.md).

Próximo: [Manter, desfazer e extrair os dados](009_projects.md)
