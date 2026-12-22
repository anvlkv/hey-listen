---
slug: 015-advanced-analysis
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 015 — Análisis avanzado: divida las bandas y represente gráficamente el canto

**En resumen.** Un segundo caso con una grabación diferente: un **filtro de salidas múltiples** divide una grabación de un pájaro con ruido en tres bandas en tres canales de salida, y un **gráfico de análisis** asigna sus analizadores y una transformada de Rhai a la banda relevante, para luego trazar el espectro, la frecuencia máxima y la curva de tono como resultados con nombre.

## El caso

La grabación es de 25,2 segundos de audio mono a 22,05 kHz (el canto de un pájaro captado en un campo ruidoso). La pregunta es concreta:

- ¿En qué banda se transmite el canto?
- ¿A qué frecuencia alcanza su punto máximo el canto, entre los cantos más fuertes?
- ¿Qué tono tiene el canto? ¿Y en qué punto el rastreador no capta nada?

Seleccione el intervalo de **10,0 a 16,0 segundos** en la línea de tiempo: ahí es donde los cantos se oyen con mayor claridad. Todo lo que se indique a continuación se refiere únicamente a esa ventana; introduzca los límites con el lápiz situado junto a la lectura de la ventana para que el inicio, el final y la duración se registren conjuntamente.

## 1. Divida la grabación en bandas

Abra **Gráficos → Gráfico de filtro**. El gráfico de filtro consiste en una entrada que se dirige a **varios nodos `output`**, cada uno en su propio canal:

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

Las tres salidas son **bandas**: el canal 0 corresponde al ruido de fondo por debajo de 800 Hz, el canal 1 a la banda de llamadas (2,5–8 kHz) y el canal 2 a los agudos por encima de 9 kHz. Importe el gráfico desde un archivo `.dot` mediante el botón de carpeta, o conecte los puertos manualmente; los puertos tienen un tipo definido y se rechaza cualquier enlace incompatible. Consulte [Modificar el sonido](004_graphs.md) para ver el editor de gráficos y el catálogo de nodos.

**Active el filtro** en la barra de herramientas de la línea de tiempo para que todos los analizadores, la vista previa y la forma de onda lean la salida del gráfico. Dado que el gráfico declara más de una salida, la pestaña del filtro ofrece un selector de **Salida**; este establece el análisis compartido `channel`:

| Resultado | Banda | Lo que muestra un espectro |
| --- | --- | --- |
| Salida 1 (canal 0) | ruido sordo, por debajo de los 800 Hz | un pico bajo cerca de los 86 Hz, con una atenuación de unos 32 dB |
| Salida 2 (canal 1) | banda de llamada, 2,5–8 kHz | El canto del pájaro: un pico cercano a los 5,37 kHz |
| Salida 3 (canal 2) | aire, por encima de 9 kHz | casi nada |

Analice una banda cada vez seleccionando su salida: la misma pestaña «Espectro» se vuelve a ejecutar en otro canal sin cambiar la fuente, la ventana ni el gráfico. Este es el objetivo de un filtro de salidas múltiples: una separación que se puede medir, no una mezcla que haya que adivinar.

## 2. Representar la banda de llamada en un único gráfico

Abra **Gráficos → Gráfico de análisis**. El gráfico guardado recorre el mismo proceso que un flujo de datos escrito ([Componer analizadores, código y gráficos](014_analysis-graphs.md)):

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

El script del nodo `rhai` es el ejemplo *Frecuencia máxima* de la paleta de código (`fn main(spec)` sobre `freqs` y `magDb`; el script completo se encuentra en la pestaña de código del nodo).

- **Los nodos analizadores se asocian a su propio canal.** Tanto `spectrum` como `pitchYin` transportan `channel: 1` (la banda de llamada), por lo que el gráfico no depende de la salida que muestre en cada momento la pestaña del filtro. Los parámetros compartidos de un nodo prevalecen sobre los del proyecto únicamente para ese nodo.
- **El modelado es un parámetro del nodo.** `spectrum` establece `includeData: true` (y `maxPoints` en «thin») porque el nodo Rhai lee sus matrices `magDb` y `freqs`; `pitchYin` alimenta directamente a su receptor de gráficos, por lo que este recibe el resultado completo independientemente del modelado.
- **Rhai es la capa de integración.** Su script devuelve la frecuencia del bin más intenso como un `scalar` tipado; la salida `print` aparece en la **Consola** de la pestaña de código y en la ficha del nodo. El contrato exacto se encuentra en la habilidad `rhai` (`skills/rhai/SKILL.md`).
- **Los sumideros son resultados con nombre.** Haga doble clic en el título de un sumidero para asignarle un nombre; el nombre es la entrada **Resultados** de la barra lateral de gráficos y el título del gráfico. Al ejecutar el gráfico no se abren los gráficos; abra un resultado desde la barra lateral o mediante **Abrir gráfico** en el nodo.

Pulse **Ejecutar** en la barra de herramientas del gráfico (o en la pestaña de código Rhai; ambas opciones ejecutan el gráfico completo). Las tres lecturas corresponden a una pasada por una ventana:

| Resultado | Valor comprendido entre 10,0 y 16,0 s | Por qué es fiable |
| --- | --- | --- |
| *Pico de llamada (Hz)* | 5372.53 | el bin más intenso del espectro de la banda de llamada, leído por Rhai |
| *Espectro de la banda de llamada* | pico −32,07 dBFS | el espectro completo del canal 1, trazado por el receptor de espectro |
| *Tono de la banda de llamada* | mediana de 889,31 Hz, 42,75 % de sonidos vocales | YIN solo detecta una frecuencia fundamental en los cantos vocales. |

Las lagunas en la pista de tono forman parte de la respuesta: en una fuente polifónica o con ruido, una fracción de voz muy por debajo del 100 % es una lectura fiel, no un error. Compruebe la ventana y el canal antes de dar por válidos los números; el gráfico muestra ambos.

## Avanzado: aspectos a tener en cuenta

- **La regla de los canales.** La pestaña **Salida** del filtro establece el `channel` compartido; el `channel` propio de un nodo analizador lo anula para ese nodo. Un gráfico que fija sus canales sigue dando la misma respuesta cuando cambia la salida de la pestaña del filtro, y esa es la razón para fijarlos.
- **`includeData` es para Rhai, no para los receptores.** Un receptor de gráficos conectado directamente a un analizador siempre recibe el resultado completo; un nodo Rhai ve la vista previa compacta (estadísticas, sin matrices) a menos que `includeData` esté activado.
- **Un filtro, tres vistas.** El gráfico del filtro se ejecuta antes de la vista previa y de todos los analizadores; las pistas de la línea de tiempo muestran una pista por canal de salida, de modo que puede ver las bandas que genera el gráfico.
- **Guárdelo.** Tanto el gráfico del filtro como el gráfico de análisis se encuentran en el archivo `.heyl` junto con la ventana, los parámetros y las anotaciones; vuelva a abrir el proyecto y la pasada estará tal y como la dejó.

## La película, de Mark

| Mark | Contenido |
| --- | --- |
| 0:06 | La grabación, la barra «Fuentes», la ventana de 10 a 16 s |
| 0:18 | Introducción de «Inicio», «Fin» y «Duración» |
| 0:27 | El gráfico del filtro de tres bandas: una entrada, tres salidas |
| 0:38 | Active el filtro y seleccione la salida 2 (la banda de llamada). |
| 0:49 | El espectro de la banda de canto alcanza su pico cerca de los 5,4 kHz |
| 0:59 | Salida 1 —el ruido de fondo— en la misma pestaña de espectro |
| 1:09 | El gráfico de análisis de la banda de llamada: analizadores asignados a canales, Rhai, sumideros |
| 1:21 | La pestaña de código de Rhai: entradas magDb y freqs, salida peakHz |
| 1:33 | Ejecute el gráfico completo; aparecerán tres resultados con nombre en la barra lateral. |
| 1:43 | Lectura del pico de la llamada: 5372,5 Hz |
| 1:51 | El gráfico del espectro de la banda de canto |
| 2:01 | La curva de tono de la banda de llamada, los silencios y todo lo demás |

## Con un agente

El mismo caso, una llamada por movimiento:

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph` valida los tipos, parámetros, puertos y tipos de aristas durante la instalación, por lo que un gráfico no válido se rechaza antes de que se realice ningún cálculo. `run_analysis_graph` proporciona el resumen de cada nodo y el valor de cada sumidero; la referencia completa se encuentra en la documentación del agente: [Gráficos de análisis](audio-analysis/analysis-graphs.md) y [Gráficos de filtro y sintetizador](audio-analysis/graphs.md).

## Desde la línea de comandos

La CLI por lotes realiza el mismo proceso en modo sin interfaz gráfica:

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0` corresponde al ruido de fondo y `channel=1` a la banda de llamada; los canales de salida son los nodos `output` del gráfico del filtro, tal y como los lee la aplicación.

## Donde proceda

Este caso combina [Dar forma al sonido](004_graphs.md) y [Crear analizadores, código y gráficos](014_analysis-graphs.md) a partir de una grabación real; [Realizar un análisis de principio a fin](012_tutorial.md) es la primera pasada por el mismo entorno de trabajo.

Volver al [índice del manual](README.md)
