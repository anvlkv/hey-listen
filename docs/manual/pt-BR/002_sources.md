---
slug: 002-sources
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 002 — Abrir, gravar ou sintetizar uma fonte

**Resumindo.** Um projeto tem exatamente uma fonte, e tudo o que você mede, filtra ou anota pertence a ela. Selecione-a na barra **Fontes**: um arquivo, uma entrada ao vivo ou uma renderização de sintetizador. Uma nova fonte substitui a antiga; o aplicativo pergunta primeiro se há trabalho não salvo.

![A barra “Fontes”, com o arquivo carregado e como ele será armazenado ao salvar](../assets/002-sources.png)

## Abrir um arquivo

1. **Fontes** abertas — a aba fixada na parte inferior da barra de atividades ou o botão **Substituir fonte** na Linha do tempo, assim que houver uma fonte.
2. Escolha **Arquivo de áudio**, depois o botão da pasta e selecione uma gravação.
3. Escolha onde o áudio deve ficar (abaixo) e, em seguida, clique em **Abrir**. O Hey Listen o decodifica e o exibe na linha do tempo.

A barra de informações mostra o que está carregado: nome, formato, taxa de amostragem, canais e como o arquivo será salvo. Abrir ou gravar uma nova fonte **substitui** a atual; a fonte anterior não é mantida.

### Onde fica o áudio

| Escolha | O que isso significa |
| --- | --- |
| **Incorporado** | As amostras são gravadas no arquivo do projeto. O projeto é independente. |
| **Linkado** | O projeto aponta para o arquivo de áudio. Mantenha os dois juntos; na mesma pasta, o caminho é armazenado de forma relativa. |
| **Link ativo** | Assim como no link, a Linha do Tempo é recarregada sempre que o arquivo é alterado — portanto, uma reexportação é feita sem precisar reabrir nada. |

Sua última escolha é lembrada para o próximo arquivo. Uma fonte já incorporada só pode passar a ser vinculada se for substituída, pois o áudio na memória não pode corresponder a um arquivo no disco. A barra de opções informa isso, em vez de ocultar a opção.

![O seletor de armazenamento: o único lugar onde um novo arquivo se torna um link](../assets/002-storage.png)

Um projeto vinculado cujo arquivo tenha desaparecido ainda é aberto, com uma linha do tempo vazia e uma caixa de diálogo para **localizar o arquivo** novamente. Ao salvar um link que não pode ser resolvido, o sistema oferece a opção de incorporar o áudio que ainda está na memória, em vez de gravar um projeto que não poderia ser reaberto.

## Gravar uma entrada ao vivo

Escolha **Microfone**, **Áudio do sistema**, **Aplicativo** ou **Microfone + sistema**. Defina o dispositivo (ou o aplicativo), o **Ganho** de entrada e observe o medidor de **Nível**. Em seguida:

- **Iniciar em** adia a gravação; **Parar após** encerra-a automaticamente (`0` = até você parar).
- **Gravar** inicia a gravação; **Pausar** e **Retomar** suspendem e retomam a gravação; **Parar** encerra a gravação.

O que você capturou se torna a fonte. Enquanto uma captura está em andamento, a barra “Fontes” permanece aberta — o botão “Parar” fica ali.

## Renderizar um sintetizador

Abra o gráfico **Synth** no Workbench e crie o patch. Em seguida, em “Sources”, selecione **Synth (gráfico)**:

- **Duração** define quantos segundos serão renderizados (até 60).
- O **Render** gera o arquivo de origem, exatamente como uma gravação faria.
- A renderização **ao vivo** é atualizada automaticamente à medida que as edições no gráfico são finalizadas, de modo que a janela de análise, as anotações e os gráficos abertos mantêm suas posições. A renderização ao vivo tem duração máxima de 10 s; use a opção “Renderizar uma vez” para qualquer coisa mais longa.

![Uma fonte de sintetizador renderizada na linha do tempo](../assets/002-synth.png)

## Avançado — detalhes de armazenamento e captura

- A troca de armazenamento é imediata para links vinculados ↔ ativos. Um link ausente é sinalizado na linha e no momento do salvamento, nunca de forma silenciosa.
- Uma captura que não consegue iniciar exibe o motivo na barra; a fonte anterior permanece inalterada.
- Ao abrir um arquivo a partir do seu sistema operacional (clicando duas vezes ou arrastando-o para dentro da janela), é iniciado um **novo projeto** com esse arquivo como fonte; já um `.heyl` arrastado é aberto diretamente como um projeto.
- Não há atalho para a fonte. Substituir a fonte inicia um novo histórico de desfazer (consulte [Manter, desfazer e remover os dados](009_projects.md)).

## Por meio de um agente

Todos esses são do tipo “app-and-headless”, salvo indicação em contrário:

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` informa a forma da fonte carregada, para que um agente possa verificar se o áudio que ele acredita ter aberto é realmente o áudio que está lá.

## Na linha de comando

A CLI gera um gráfico de sintetizador e pode criar um projeto a partir de qualquer um dos dois tipos de fonte:

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

A captura ao vivo requer uma janela, um dispositivo e uma pessoa; portanto, a CLI não grava.

Próximo: [Enquadrar a questão na linha do tempo](003_timeline.md)
