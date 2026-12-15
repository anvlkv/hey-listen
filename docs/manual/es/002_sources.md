---
slug: 002-sources
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 002 — Abrir, grabar o sintetizar una fuente

**En resumen.** Un proyecto tiene exactamente una fuente, y todo lo que midas, filtres o anotes pertenece a ella. Selíctala en la barra **Fuentes**: un archivo, una entrada en directo o una reproducción de sintetizador. Una nueva fuente sustituye a la anterior; la aplicación te preguntará primero si hay trabajo sin guardar.

![La barra «Fuentes», con el archivo cargado y cómo se guardará al guardar el documento](../assets/002-sources.png)

## Abrir un archivo

1. **Fuentes** abiertas: la pestaña fijada en la parte inferior de la barra de actividades o el botón **Sustituir fuente** en la línea de tiempo, una vez que existe una fuente.
2. Selecciona **Archivo de audio**, a continuación el botón de carpeta y elige una grabación.
3. Elige dónde quieres que se guarde el audio (más abajo) y, a continuación, haz clic en **Abrir**. Hey Listen lo descodifica y lo muestra en la línea de tiempo.

La barra muestra lo que está cargado: nombre, formato, frecuencia de muestreo, canales y cómo se almacenará al guardarlo. Al abrir o grabar una nueva fuente, **se sustituye** la actual; la fuente anterior no se conserva.

### Dónde se encuentra el audio

| Elección | Qué significa |
| --- | --- |
| **Incrustado** | Las muestras se guardan en el archivo del proyecto. El proyecto se puede llevar por sí solo. |
| **Enlazado** | El proyecto apunta al archivo de audio. Mantén ambos juntos; si están en la misma carpeta, la ruta se almacena de forma relativa. |
| **Enlace activo** | Al igual que en el enlace, la línea de tiempo se actualiza cada vez que cambia el archivo, por lo que al volver a exportar no hace falta volver a abrir nada. |

Tu última elección se guarda para el siguiente archivo. Una fuente ya incrustada solo puede convertirse en un enlace sustituyéndola, ya que el audio almacenado en memoria no puede hacer referencia a un archivo del disco. La barra lo indica claramente, en lugar de ocultar la opción.

![El selector de almacenamiento: el único lugar donde un archivo nuevo se convierte en un enlace](../assets/002-storage.png)

Un proyecto vinculado cuyo archivo se haya perdido se abre de todos modos, con una línea de tiempo vacía y un cuadro de diálogo para **localizar el archivo** de nuevo. Al guardar un enlace que no se puede resolver, se ofrece la opción de incrustar el audio que aún se encuentra en la memoria, en lugar de guardar un proyecto que no se podría volver a abrir.

## Grabar una entrada en directo

Selecciona **Micrófono**, **Audio del sistema**, **Aplicación** o **Micrófono + sistema**. Configura el dispositivo (o la aplicación), la **Ganancia** de entrada y observa el indicador de **Nivel**. A continuación:

- **Iniciar en** retrasa la grabación; **Detener después de** la detiene automáticamente (`0` = hasta que la detengas).
- **Grabar** inicia la grabación; **Pausa** y **Reanudar** la detienen y la reanudan, respectivamente; **Detener** finaliza la toma.

Lo que has capturado se convierte en la fuente. Mientras se está ejecutando una captura, la barra «Fuentes» permanece abierta; el botón «Detener» se encuentra ahí.

## Renderizar un sintetizador

Abre el gráfico **Synth** en Workbench y crea el patch. A continuación, en «Fuentes», selecciona **Synth (gráfico)**:

- **Duración** establece el número de segundos que se va a renderizar (hasta 60).
- **Render** genera el archivo de origen, exactamente igual que lo haría una grabación.
- **En tiempo real** se vuelven a generar los gráficos a medida que se asientan los cambios en el gráfico, de modo que la ventana de análisis, las anotaciones y los gráficos abiertos mantienen sus posiciones. Las representaciones en tiempo real tienen una duración máxima de 10 s; utiliza la opción «Generar una vez» para cualquier duración superior.

![Una fuente de sintetizador renderizada en la línea de tiempo](../assets/002-synth.png)

## Avanzado: detalles de almacenamiento y captura

- El cambio de almacenamiento es inmediato para los enlaces vinculados ↔ activos. Si falta un enlace, se notifica en la ruta y en el momento del guardado; nunca de forma silenciosa.
- Si una captura no se inicia, se muestra el motivo en la barra; la fuente anterior no se ve afectada.
- Al abrir un archivo desde tu sistema operativo (haciendo doble clic o arrastrándolo a la ventana), se inicia un **nuevo proyecto** con ese archivo como fuente; en cambio, si arrastras un `.heyl`, se abre como un proyecto.
- No hay ningún atajo para la fuente. Al sustituir la fuente se inicia un nuevo historial de deshacer (véase [Conservar, deshacer y eliminar los datos](009_projects.md)).

## Con un agente

Todos ellos son de tipo «app-and-headless», salvo que se indique lo contrario:

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` indica la forma de la fuente cargada, de modo que un agente puede comprobar que el audio que cree haber abierto es, efectivamente, el que se encuentra allí.

## Desde la línea de comandos

La CLI genera un gráfico de sintetizador y puede crear un proyecto a partir de cualquiera de estos dos tipos de fuentes:

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

La captura en directo requiere una ventana, un dispositivo y una persona, por lo que la CLI no graba.

Siguiente: [Enmarcar la pregunta en la línea temporal](003_timeline.md)
