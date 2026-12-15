---
slug: 005-analyzers
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 005 — Mide lo que hay dentro de la ventana

**En resumen.** Los analizadores convierten la ventana de análisis en cifras que puedes leer, comparar y utilizar como argumento. Todos miden la misma ventana con los mismos parámetros compartidos, por lo que dos gráficos nunca discrepan sobre qué es «la señal».

![El espectro de la ventana de 31,2 s del ejemplo](../assets/005-spectrum.png)

## Elige una herramienta según la pregunta

Empieza por lo que quieres saber, no por la lista. Todas las herramientas se encuentran en `list_analyzers` y en la barra lateral; esta tabla es el camino más corto entre una pregunta y una herramienta.

| Pregunta | Abrir |
| --- | --- |
| ¿En qué momentos hay mucho ruido y en cuáles hay silencio? | *Forma de onda*, *Niveles*, *RMS por trama* (dominio del tiempo) |
| ¿Qué frecuencias hay? | *Espectro*, *Espectrograma* (espectral) |
| ¿Cómo se distribuye la energía? | *Espectrograma de Mel*, *Cromagrama*, *MFCC* (espectral) |
| ¿Es muy brillante o más bien apagado? | *Centroide espectral*, *atenuación*, *ancho de banda*, *cresta* (espectral) |
| ¿Es un sonido tonal o ruidoso? | *Planicidad espectral*, *relación armónica*, *frecuencia de cruce por cero*, *tonalidad* |
| ¿Dónde cambia el espectro? | *Flujo espectral*, *Entropía espectral* |
| ¿En qué campo y cuándo? | *Altura tonal (pYIN / YIN / autocorrelación)*, *Segmentos de nota* (Altura tonal / melodía) |
| ¿A qué velocidad y dónde se producen los impactos? | *Tempo*, *Inicios*, *Tiempos fuertes* (Ritmo / tempo) |
| ¿Qué nivel de ruido tiene en términos absolutos? | *LUFS integrado*, *Rango de volumen*, *Volumen (momentáneo)* |
| ¿Qué volumen *parece* tener? | *Intensidad sonora (sone/phon)*, *Nitidez*, *Rugosidad*, *Intensidad de fluctuación*, *Enmascaramiento* (Percepción) |
| ¿Es el nivel o el tono el que oscila? | *Modulación AM/FM* (Spectral) |

1. Selecciona la sección en la barra de actividades o busca en la barra lateral por nombre o palabra clave: al escribir «brillo» aparecerá *Centroide espectral*.
2. Haz clic en la herramienta. Se convertirá en una pestaña de Workbench; al volver a abrirla, se seleccionará esa pestaña en lugar de crearse una segunda.
3. Lee primero la línea que aparece debajo del título del gráfico: en ella se indican el pico, los parámetros realmente utilizados y el número de fotogramas. Si esos parámetros no son los que esperabas, el gráfico no responde a la pregunta que has formulado.
4. Pasa el cursor por encima del gráfico para ver los valores de un punto concreto. Haz clic con el botón derecho del ratón para establecer el inicio o el final de la ventana en ese punto, o para añadir una anotación.

## Lee el resultado

Cada herramienta cuenta con una ventana emergente **Acerca de**: qué mide, cómo interpretarla y cuáles son sus límites. Léela antes de dar por buena una cifra, sobre todo en el caso de las herramientas perceptivas.

![La ventana emergente «Acerca de»: qué mide la herramienta y cómo interpretarla](../assets/005-about.png)

*Los valores de lectura* (intensidad sonora integrada, rango de intensidad sonora) son cifras únicas. *Los gráficos* (espectros, espectrogramas, trazas de altura tonal, modulación) son ejes que puedes examinar. *Las tablas*, como los segmentos de notas detectados, asocian cada fila a un tiempo y un nivel. Algunos gráficos incluyen una ficha de detalle para el punto situado bajo el puntero.

## Avanzado: dos niveles de configuración

**Compartido** (Barra de herramientas → icono de los controles deslizantes): **Tamaño de la FFT**, **Salto/solapamiento**, **Ventana**, **Frecuencia de análisis**, **Solapamiento aleatorio**, **Rango de frecuencias**, además de los parámetros del modelo: la banda de búsqueda de tono y el nivel de calibración. Al editar uno de ellos, se vuelven a ejecutar todas las herramientas abiertas, ya que describen la misma señal.

![Los parámetros de análisis compartidos, que lee cada herramienta abierta](../assets/005-params.png)

**Por herramienta** (el botón **Params** de la pestaña): opciones que pertenecen a una sola medición, como una puerta en dB o un umbral YIN. Nunca afectan a otra herramienta.

**Mientras se está ejecutando.** Una herramienta lenta mantiene su pestaña abierta, muestra el progreso y se puede **cancelar**. Una ejecución sustituida por una ventana más reciente se descarta, en lugar de finalizar de forma silenciosa y mostrar un resultado erróneo.

**Las herramientas perceptivas necesitan calibración.** La intensidad sonora, la nitidez, la aspereza, la intensidad de las fluctuaciones, la tonalidad y el enmascaramiento dan valores cercanos a cero, mientras que `calibrationDbSpl` es 0, ya que las unidades absolutas necesitan una referencia. Considera los modelos como una guía: están calibrados con respecto a una señal de referencia, no con respecto a la presión sonora real de tu grabación.

## Con un agente

Un agente obtiene el mismo catálogo y los mismos resultados, en tres niveles de detalle. Empieza por lo más sencillo y ve ampliando la búsqueda solo cuando el resumen no sea suficiente:

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` realiza el cálculo sin abrir una pestaña; `transient: true` significa que la ventana, los parámetros y las opciones de la llamada no modifican el proyecto.
- `channels: [0, 1]` ejecuta la misma herramienta una vez por cada canal de salida, lo que permite comparar las bandas de un filtro de múltiples salidas en una sola llamada.
- `noteMetrics.bounds` proporciona todos los intervalos de notas detectados, incluso en la respuesta compacta, por lo que la segmentación no requiere las matrices completas.

## Desde la línea de comandos

Un analizador en una ventana, o una herramienta en varias ventanas:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

El contenedor es el mismo que devuelve MCP: ventana efectiva y configuración, un resumen canónico y el resultado. `--format json` escribe el formato autodescriptivo; `--format csv` escribe una matriz amplia junto con su información de procedencia.

Siguiente: [Quédate con lo que encuentres](006_annotations.md)
