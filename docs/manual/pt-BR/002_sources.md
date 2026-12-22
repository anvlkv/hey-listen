---
slug: 002-sources
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 002 — Abra, grave ou sintetize uma fonte

**Em resumo.** Um projeto possui exatamente uma fonte, e tudo o que o senhor mede, filtra ou anota pertence a ela. Selecione-a na barra **Fontes**: um arquivo, uma entrada em tempo real ou uma renderização do sintetizador. Uma nova fonte substitui a anterior; o aplicativo pergunta primeiro se há trabalho não salvo.

![A barra **Fontes**, com o arquivo carregado e como um salvamento irá armazená-lo](../assets/002-sources.png)

## Abra um arquivo

1. Abra **Fontes** — a aba fixada na parte inferior da barra de atividades ou o botão **Substituir fonte** na Linha do Tempo, assim que uma fonte existir.
2. Selecione **Arquivo de áudio**, em seguida o botão de pasta e escolha uma gravação.
3. Escolha onde o áudio deve ser inserido (abaixo) e, em seguida, clique em **Abrir**. O Hey Listen o decodifica e o desenha na Linha do Tempo.

A barra mostra o que está carregado: nome, formato, taxa de amostragem, canais e como um salvamento irá armazená-lo. Abrir ou gravar uma nova fonte **substitui** a atual; a fonte anterior não é mantida.

### Onde o áudio está armazenado

| Escolha | O que isso significa |
| --- | --- |
| **Incorporado** | As amostras são gravadas no arquivo do projeto. O projeto é independente. |
| **Vinculado** | O projeto aponta para o arquivo de áudio. Mantenha os dois juntos; na mesma pasta, o caminho é armazenado de forma relativa. |
| **Link ativo** | Assim como no “Linked”, a Linha do Tempo é recarregada sempre que o arquivo é alterado — portanto, uma reexportação ocorre sem a necessidade de reabrir nada. |

Sua última escolha é lembrada para o próximo arquivo. Uma fonte já incorporada só pode se tornar vinculada ao ser substituída, pois o áudio na memória não pode atestar a existência de um arquivo no disco. A barra de opções indica isso, em vez de ocultar a opção.

![O seletor de armazenamento: o único lugar onde um novo arquivo se torna um link](../assets/002-storage.png)

Um projeto vinculado cujo arquivo tenha desaparecido ainda é aberto, com uma Linha do Tempo vazia e uma caixa de diálogo para **localizar o arquivo** novamente. Ao salvar um link que não pode ser resolvido, o aplicativo oferece a opção de incorporar o áudio que ainda está na memória, em vez de gravar um projeto que não poderia ser reaberto.

## Grave uma entrada ao vivo

Selecione **Microfone**, **Áudio do sistema**, **Aplicativo** ou **Microfone + sistema**. Defina o dispositivo (ou o aplicativo), o **Ganho** de entrada e observe o medidor de **Nível**. Em seguida:

- **Iniciar em** adia a gravação; **Parar após** encerra-a automaticamente (`0` = até que o(a) senhor(a) pare).
- **Gravar** inicia, **Pausar** e **Retomar** suspendem e continuam, **Parar** encerra a gravação.

O que você capturou se torna a fonte. Enquanto uma captura está em andamento, a barra **Fontes** permanece aberta — o botão **Parar** fica ali.

## Renderize um sintetizador

Abra o gráfico **Synth** no Workbench e crie o patch. Em seguida, em **Fontes**, escolha **Synth (gráfico)**:

- **Duração** define quantos segundos serão renderizados (até 60).
- **Renderizar** cria a fonte, exatamente como uma gravação faria.
- A renderização **ao vivo** é atualizada no local à medida que as edições no gráfico são finalizadas, de modo que a janela de análise, as anotações e os gráficos abertos mantêm suas posições. As renderizações ao vivo têm limite de 10 s; utilize a opção “Renderizar uma vez” para qualquer coisa mais longa.

![Uma fonte de sintetizador renderizada na Linha do Tempo](../assets/002-synth.png)

## Avançado — detalhes de armazenamento e captura

- A troca de armazenamento é imediata para links ↔ ativos. Um link ausente é sinalizado na barra lateral e no momento do salvamento, nunca de forma silenciosa.
- Uma captura que não consiga iniciar exibe o motivo na barra; a fonte anterior permanece inalterada.
- Abrir um arquivo a partir do seu sistema operacional (clique duas vezes ou arraste-o para a janela) inicia um **novo projeto** com esse arquivo como fonte; um `.heyl` arrastado, por sua vez, abre como um projeto.
- Não há atalho para a fonte. Substituir a fonte inicia um novo histórico de desfazer (consulte [Manter, desfazer e extrair os dados](009_projects.md)).

## Com um agente

Todos esses recursos são exclusivos do aplicativo e não estão disponíveis na versão sem interface gráfica, salvo indicação em contrário:

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` informa a forma da fonte carregada, para que um agente possa verificar se o áudio que ele acredita ter aberto é, de fato, o áudio que está presente.

## A partir da linha de comando

A CLI renderiza um gráfico de síntese e pode construir um projeto a partir de qualquer um dos tipos de fonte:

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

A captura ao vivo requer uma janela, um dispositivo e uma pessoa; portanto, a CLI não grava.

Próximo: [Enquadrar a questão na Linha do Tempo](003_timeline.md)
