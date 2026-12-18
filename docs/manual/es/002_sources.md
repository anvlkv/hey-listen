---
slug: 002-sources
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 002 — Abra, grabe o sintetice una fuente

**En resumen.** Un proyecto tiene exactamente una fuente, y todo lo que mida, filtre o anote pertenece a ella. Selecciónela en el panel **Fuentes**: un archivo, una entrada en tiempo real o una reproducción del sintetizador. Una nueva fuente sustituye a la anterior; la aplicación le preguntará primero si hay trabajo sin guardar.

![La barra «Fuentes», con el archivo cargado y cómo se almacenará al guardarlo](../assets/002-sources.png)

## Abra un archivo

1. Abra **Fuentes** —la pestaña fijada en la parte inferior de la barra de actividades— o el botón **Reemplazar fuente** en la línea de tiempo una vez que exista una fuente.
2. Seleccione **Archivo de audio**, a continuación el botón de carpeta y elija una grabación.
3. Elija dónde debe ubicarse el audio (más abajo) y, a continuación, haga clic en **Abrir**. Hey Listen lo decodifica y lo traza en la línea de tiempo.

La barra muestra lo que está cargado: nombre, formato, frecuencia de muestreo, canales y cómo se almacenará al guardarlo. Al abrir o grabar una nueva fuente, **se sustituye** la actual; la fuente anterior no se conserva.

### Dónde se encuentra el audio

| Elección | Qué significa esto |
| --- | --- |
| **Incrustado** | Las muestras se escriben en el archivo del proyecto. El proyecto viaja por sí solo. |
| **Enlaces** | El proyecto apunta al archivo de audio. Mantenga ambos juntos; si se encuentran en la misma carpeta, la ruta se almacena de forma relativa. |
| **Enlace activo** | Al igual que en «Linked», la línea de tiempo se recarga cada vez que cambia el archivo, por lo que una reexportación se realiza sin necesidad de volver a abrir nada. |

Su última elección se recuerda para el siguiente archivo. Una fuente ya incrustada solo puede vincularse sustituyéndola, ya que el audio en memoria no puede hacer referencia a un archivo en el disco. La barra lo indica claramente en lugar de ocultar la opción.

![El selector de almacenamiento: el único lugar donde un nuevo archivo se convierte en un enlace](../assets/002-storage.png)

Un proyecto vinculado cuyo archivo haya desaparecido se abre de todos modos, con una línea de tiempo vacía y un cuadro de diálogo para **localizar el archivo** de nuevo. Al guardar un enlace que no se puede resolver, se le ofrece la opción de incrustar el audio que aún se encuentra en memoria, en lugar de guardar un proyecto que no se podría volver a abrir.

## Grabe una entrada en directo

Seleccione **Micrófono**, **Audio del sistema**, **Aplicación** o **Micrófono + sistema**. Configure el dispositivo (o la aplicación), la **Ganancia** de entrada y observe el medidor de **Nivel**. A continuación:

- **Iniciar en** retrasa la grabación; **Detener después de** la finaliza automáticamente (`0` = hasta que usted la detenga).
- **Grabar** inicia la grabación, **Pausa** y **Reanudar** la detienen y la reanudan, respectivamente, y **Detener** finaliza la toma.

Lo que haya capturado se convierte en la fuente. Mientras se está ejecutando una captura, la barra «Fuentes» permanece abierta; el botón «Detener» se encuentra allí.

## Generar un sintetizador

Abra el gráfico **Synth** en el Workbench y cree el patch. A continuación, en **Fuentes**, seleccione **Synth (gráfico)**:

- **Duración** establece el número de segundos que se va a reproducir (hasta 60).
- **Render** crea la fuente, exactamente igual que lo haría una grabación.
- **En tiempo real** se vuelve a renderizar sobre la marcha a medida que se asientan las ediciones del gráfico, de modo que la ventana de análisis, las anotaciones y los gráficos abiertos mantienen sus posiciones. Los renderizados en tiempo real tienen un límite de 10 s; utilice «Renderizar una vez» para cualquier duración superior.

![Una fuente de sintetizador renderizada en la línea de tiempo](../assets/002-synth.png)

## Avanzado: detalles de almacenamiento y captura

- El cambio de almacenamiento es inmediato para los enlaces vinculados ↔ en tiempo real. Si falta un enlace, se indica en la barra lateral y en el momento de guardar; nunca de forma silenciosa.
- Si una captura no se inicia, se muestra el motivo en la barra; la fuente anterior permanece inalterada.
- Al abrir un archivo desde su sistema operativo (haciendo doble clic o arrastrándolo a la ventana) se inicia un **nuevo proyecto** con ese archivo como fuente; en cambio, si arrastra un `.heyl`, este se abre como un proyecto.
- No existe ningún atajo para las fuentes. Al sustituir la fuente se inicia un nuevo historial de deshacer (véase [Conservar, deshacer y extraer los datos](009_projects.md)).

## Con un agente

Todos estos elementos se ejecutan en la aplicación y en modo sin interfaz gráfica, salvo que se indique lo contrario:

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` informa de la estructura de la fuente cargada, de modo que un agente puede comprobar que el audio que cree haber abierto es, efectivamente, el audio que se encuentra allí.

## Desde la línea de comandos

La CLI genera un gráfico de síntesis y puede crear un proyecto a partir de cualquiera de los dos tipos de fuente:

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

La captura en directo requiere una ventana, un dispositivo y una persona, por lo que la CLI no graba.

Siguiente: [Enmarque la pregunta en la línea de tiempo](003_timeline.md)
