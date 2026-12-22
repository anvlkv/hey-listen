---
slug: 005-analyzers
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 005 — Mida lo que contiene la ventana

**En resumen.** Los analizadores convierten la ventana de análisis en cifras que puede leer, comparar y utilizar como argumento. Todos miden la misma ventana con los mismos parámetros compartidos, por lo que dos gráficos nunca discrepan sobre qué es «la señal».

![El espectro de la ventana de 31,2 s del ejemplo](../assets/005-spectrum.png)

## Elija una herramienta en función de la pregunta

Empiece por lo que desea saber, no por la lista. Todas las herramientas se encuentran en `list_analyzers` y en la barra lateral; esta tabla es el camino más corto entre una pregunta y una herramienta.

| Pregunta | Abrir |
| --- | --- |
| ¿En qué puntos se oye más alto o más bajo? | *Forma de onda*, *Niveles*, *RMS por trama* (dominio del tiempo) |
| ¿Qué frecuencias están presentes? | *Espectro*, *Espectrograma* (Espectral) |
| ¿Cómo se distribuye la energía? | *Espectrograma de Mel*, *Cromagrama*, *MFCC* (espectral) |
| ¿Es brillante o apagado? | *centroide espectral*, *atenuación*, *ancho de banda*, *cresta* (espectral) |
| ¿Es tonal o ruidoso? | *Planicidad espectral*, *relación armónica*, *frecuencia de cruce por cero*, *tonalidad* |
| ¿Dónde cambia el espectro? | *Flujo espectral*, *Entropía espectral* |
| ¿Qué tono y cuándo? | *Tono (pYIN / YIN / autocorrelación)*, *Segmentos de nota* (Tono / melodía) |
| ¿A qué velocidad y dónde se producen los picos? | *Tempo*, *Onsets*, *Downbeats* (Ritmo / tempo) |
| ¿Qué volumen tiene en términos absolutos? | *LUFS integrado*, *rango de volumen*, *volumen (momentáneo)* |
| ¿A qué volumen *suena*? | *Intensidad sonora (sone/phon)*, *Nitidez*, *Rugosidad*, *Intensidad de fluctuación*, *Enmascaramiento* (Percepción) |
| ¿Es el nivel o el tono el que fluctúa? | *Modulación AM/FM* (Espectral) |

1. Seleccione la sección en la barra de actividades o busque en la barra lateral por nombre o palabra clave: al buscar «brillo» encontrará *Centroide espectral*.
2. Haga clic en la herramienta. Se convertirá en una pestaña de Workbench; al volver a abrirla, se activará esa pestaña en lugar de crearse una segunda.
3. Lea primero la línea situada debajo del título del gráfico: en ella se indican el pico, los ajustes realmente utilizados y el recuento de fotogramas. Si esos ajustes no son los que esperaba, el gráfico no está respondiendo a la pregunta que ha formulado.
4. Pase el cursor por encima del gráfico para ver los valores en un punto concreto. Haga clic con el botón derecho del ratón para establecer allí el inicio o el final de la ventana, o para añadir una anotación.

## Lea el resultado

Cada herramienta cuenta con una ventana emergente **Acerca de**: qué mide, cómo interpretarla y cuáles son sus límites. Léala antes de confiar en una cifra, especialmente en el caso de las herramientas perceptivas.

![La ventana emergente «Acerca de»: qué mide la herramienta y cómo interpretarla](../assets/005-about.png)

Las *lecturas* (intensidad sonora integrada, rango de intensidad sonora) son cifras únicas. Los *gráficos* (espectros, espectrogramas, trazas de tono, modulación) son ejes que puede examinar. Las *tablas*, como los segmentos de notas detectados, asocian cada fila a un tiempo y un nivel. Algunos gráficos incluyen una ficha de detalle para el punto situado bajo el puntero.

## Avanzado: dos niveles de configuración

**Compartidos** (Barra de herramientas → el icono de los controles deslizantes): **Tamaño de la FFT**, **Salto / solapamiento**, **Ventana**, **Frecuencia de análisis**, **Solapamiento aleatorio**, **Rango de frecuencias**, además de los parámetros del modelo: la banda de búsqueda de tono y el nivel de calibración. Al editar uno de ellos, se vuelven a ejecutar todas las herramientas abiertas, ya que describen la misma señal.

![Los parámetros de análisis compartidos, que lee toda herramienta abierta](../assets/005-params.png)

**Por herramienta** (el botón **Params** de la pestaña): opciones que pertenecen a una medición concreta, como una puerta en dB o un umbral YIN. Nunca afectan a otra herramienta.

**Mientras se ejecuta.** Una herramienta lenta mantiene su pestaña abierta, muestra el progreso y se puede **cancelar**. Una ejecución sustituida por una ventana más reciente se descarta en lugar de finalizar silenciosamente y arrojar un resultado erróneo.

**Las herramientas perceptivas requieren calibración.** La intensidad sonora, la nitidez, la aspereza, la intensidad de las fluctuaciones, la tonalidad y el enmascaramiento indican valores cercanos a cero cuando `calibrationDbSpl` es 0, ya que las unidades absolutas necesitan una referencia. Considere los modelos como una guía: están calibrados con respecto a una señal de referencia, no con respecto a la presión sonora real de su grabación.

## Con un agente

Un agente obtiene el mismo catálogo y los mismos resultados, en tres niveles de detalle. Empiece por lo básico y amplíe la información solo cuando el resumen no sea suficiente:

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` realiza el cálculo sin abrir una pestaña; `transient: true` significa que la ventana, los parámetros y las opciones de la llamada no modifican el proyecto.
- `channels: [0, 1]` ejecuta la misma herramienta una vez por canal de salida, lo que permite comparar las bandas de un filtro de salidas múltiples en una sola llamada.
- `noteMetrics.bounds` proporciona cada intervalo de nota detectado, incluso en la respuesta compacta, por lo que la segmentación no requiere las matrices completas.
- Las respuestas decimadas adoptan por defecto el valor `maxPointsMode: "poi"` (punto de interés): se conservan los extremos, los valores mínimo y máximo de cada columna, los picos y valles más destacados, las transiciones abruptas y los fotogramas más ricos y más apagados de una matriz o un espectrograma; el resto del presupuesto se distribuye entre los huecos más grandes. Indique `"uniform"` para un espaciado uniforme.

## Desde la línea de comandos

Un analizador para una ventana, o una herramienta para varias ventanas:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

El contenido es el mismo que devuelve MCP: ventana efectiva y ajustes, un resumen canónico y el resultado. `--format json` genera el formato autodescriptivo; `--format csv` genera una matriz amplia junto con su información de procedencia.

Siguiente: [Conserve lo que encuentre](006_annotations.md)
