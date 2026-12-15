---
slug: 012-tutorial
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 012 — Realiza un análisis de principio a fin

**En resumen.** Cada capítulo trata una parte de la ventana. Este los ordena de la siguiente manera: una grabación, una pregunta, un paso —decir qué es el sonido, delimitar la parte relevante, caracterizarla, comprobar el bucle con más de una herramienta, anotar las pruebas, escuchar, comparar y extraer los datos—.

Es la versión escrita del vídeo de cuatro minutos que aparece más arriba, y cada pantalla que se muestra en él se ha grabado desde la aplicación. Si sigues los pasos del proyecto de ejemplo, los números de una imagen coincidirán con los de la siguiente.

![Ventana de análisis del ejemplo, medida mediante el espectro](../assets/005-spectrum.png)

## La forma de un pase

Cinco pasos, que se repiten hasta que se responda a la pregunta:

| Mover | Pregunta a la que responde | Dónde |
| --- | --- | --- |
| **Pregunta** | ¿Qué es lo que estoy escuchando? | tu propia cabeza, entonces [003](003_timeline.md) |
| **Marco** | ¿En qué parte de la grabación se plantea la pregunta? | la ventana de análisis |
| **Medida** | ¿Qué indican las cifras sobre ese aspecto? | los analizadores |
| **Comprobar** | ¿Coinciden dos lecturas independientes? | una segunda herramienta, y luego tu oído |
| **Conservar** | ¿Qué quiero poder enseñar más adelante? | anotaciones, el proyecto, una exportación |

Un análisis no es un proceso lineal: si una comprobación falla, te lleva a replantear la cuestión desde una perspectiva diferente, y si no puedes defender ese planteamiento, te lleva a plantearte una pregunta más concreta.

## 1. Di qué sonido es

Abre una fuente: un archivo, una captura o una reproducción de sintetizador ([002](002_sources.md)). Antes de realizar cualquier medición, comprueba el panel «Fuentes»: el nombre del archivo, la frecuencia de muestreo, el número de canales y cómo se guardará el audio (**incrustado** en el archivo `.heyl` o **vinculado** a la ruta).

Hay dos factores que determinan el significado del resto de las cifras. La frecuencia de muestreo establece la frecuencia más alta que se puede percibir. El número de canales determina si se analiza una pista o la mezcla final. Una grabación que no se pueda describir en una sola línea es una grabación que se interpretará erróneamente.

## 2. Plantea la pregunta

La línea de tiempo contiene la grabación completa; la franja sombreada es la **ventana de análisis**, y es la única parte que cualquier herramienta puede medir ([003](003_timeline.md)).

![La línea de tiempo, la ventana y la barra de canales](../assets/003-timeline.png)

1. Arrastra el cursor por la forma de onda para seleccionarla, igual que se selecciona texto; arrastra un borde para ajustarla.
2. O bien, introduce unos límites exactos: el lápiz que aparece junto a la lectura abre los campos **Inicio**, **Fin** y **Duración**.
3. Las flechas que hay junto a él permiten avanzar y retroceder por las ventanas recientes, por lo que es muy sencillo comparar las posibles composiciones.

El fragmento de ejemplo de la película va de **1:00.00 a 1:31.20**: un bucle de 31,2 segundos de un preludio de Grieg. Lo suficientemente corto como para escucharlo dos veces, lo suficientemente largo como para contener una frase.

**El zoom no ajusta el encuadre.** Desplázate para hacer zoom; pulsa `0` para ajustar la imagen a la fuente y `Z` para ajustar el zoom a la ventana. El zoom cambia lo que ves, pero nunca lo que se mide.

## 3. Caracterízalo

Empieza por lo general y luego ve concretando. Cada una de ellas responde a una pregunta diferente sobre la misma ventana, y todas comparten una misma cuadrícula de ajustes.

| Herramienta | Te dice | Estad atentos a |
| --- | --- | --- |
| *Espectro* | qué frecuencias transportan energía en toda la ventana | calcula el tiempo medio de ausencia |
| *Espectrograma* | adónde se desplaza esa energía y dónde se acumula | El brillo no es lo mismo que el volumen |
| *Intensidad sonora (momentánea)* | el vaivén, en LUFS | No hace falta calibrarlo para que tenga sentido |
| *Pitch (pYIN)* | lo fundamental como una línea | En los acordes densos, en la mayoría de los casos no indica la altura del sonido. |
| *Tempo* / *Inicios* | el pulso y dónde se producen los ataques | Lee el signo de confianza que precede al número |

Abre una herramienta desde la sección de la barra de actividades o busca en la barra lateral por palabra clave: al escribir «brillo» aparecerá *Centroide espectral*. La herramienta se abre una sola vez: al volver a hacer clic en ella, se activa su pestaña.

**Lee primero la línea que aparece debajo del título del gráfico.** En ella se indican el pico, los ajustes que se han utilizado realmente y el número de fotogramas. Si esos datos no se corresponden con lo que esperabas, el gráfico aún no responde a tu pregunta.

![Los parámetros de análisis compartidos, que lee cada herramienta abierta](../assets/005-params.png)

**Una cuadrícula.** Barra de herramientas → controles deslizantes: **Tamaño de la FFT**, **Salto / solapamiento**, **Ventana**, **Frecuencia de análisis**, **Solapamiento aleatorio**, **Rango de frecuencias**, además de los parámetros del modelo. Al editar una, se vuelven a ejecutar todas las herramientas abiertas, ya que describen la misma señal. El botón **Parámetros** de cada herramienta contiene opciones que pertenecen exclusivamente a esa medición —una puerta en dB, un umbral YIN— y nunca afecta a otra herramienta.

## 4. Formula la pregunta de forma concreta

En cuanto sepas más o menos dónde cambia el sonido, deja de navegar: escribe en la ventana. Todas las herramientas abiertas se vuelven a ejecutar únicamente en ese tramo, y su gráfico se actualiza en lugar de mostrar una vista desactualizada.

La línea de tiempo también permite realizar acciones directamente sobre ella: haz clic con el botón derecho del ratón en la forma de onda para seleccionar *Establecer el inicio de la ventana aquí*, *Establecer el final de la ventana aquí*, *Añadir una anotación aquí*, *Ventana: fuente completa*, *Acercar a la ventana*, *Ajustar todo* y *Ajustar a la cuadrícula y a los marcadores*.

![Menú contextual de la línea de tiempo](../assets/003-menu.png)

La función **Ajustar** está desactivada por defecto. Actívala cuando quieras que un controlador se sitúe sobre la cuadrícula de la regla o sobre un marcador; déjala desactivada cuando quieras que el fotograma se sitúe exactamente donde lo has arrastrado.

**A continuación, haz un bucle.** Un bucle solo es un bucle si sus dos extremos coinciden. Tres lecturas, tres herramientas:

| Comprobar | Herramienta | ¿Qué lo delataría? |
| --- | --- | --- |
| Nivel | *RMS por fotograma* | los marcos del primer y el último sobre difieren en cuanto al nivel |
| Brillo | *Centroide espectral* | el centroide da un salto en Hz a lo largo de la unión |
| Tono | *Pitch (pYIN)* | los cambios fundamentales, o bien no se informa de ellos, en un extremo |

`frameRms` muestra detalles a nivel de muestra solo en un intervalo corto: un intervalo de 31 segundos amplía el salto a milisegundos, así que utilízalo como una envolvente, no como un medidor con precisión de muestra. En una fuente polifónica, una pista de tono que no muestra ningún dato es una respuesta veraz, no un error.

## 5. Anota las pruebas

Una **anotación** es una nota que se adjunta a un momento o a un intervalo, en la que quedan congelados los valores y ajustes que la generaron ([006](006_annotations.md)).

![Una anotación seleccionada, dibujada en la línea de tiempo y en todos los gráficos basados en el tiempo](../assets/006-annotations.png)

1. Pulsa `N` para añadir uno en el indicador de reproducción, o utiliza **+** en el rail, en la barra de herramientas de la línea de tiempo o al hacer clic con el botón derecho del ratón en un gráfico.
2. Escríbelo en Markdown; la primera línea se convertirá en el título.
3. Pulsa `Cmd/Ctrl+Enter` para guardar. Al escribir una nota, la ventana ni el indicador de reproducción se desplazan.
4. Selecciónalo para verlo representado en la barra, en el carril de anotaciones de la línea de tiempo y en todos los gráficos temporales a la vez.

Lo importante es la instantánea congelada. Si más tarde modificas la FFT o vuelves a ejecutar la herramienta, la tarjeta conserva lo que has visto; cuando la lectura en tiempo real varía, aparece tachada junto a la congelada.

## 6. Escucha

Las cifras reducen el número de candidatos; el oído es quien decide ([008](008_preview.md)).

- `Space` reproduce la ventana de análisis en bucle; `Shift+Space` detiene la reproducción y mantiene la posición del indicador de reproducción.
- `L` activa o desactiva el bucle, `F` sigue el indicador de reproducción y `playhead / source duration` muestra la posición.
- Reduce la velocidad en el menú emergente de velocidad: la escala es logarítmica, y la velocidad modifica lo que oyes, nunca lo que se mide.
- El indicador de reproducción compartido aparece en todos los gráficos basados en el tiempo, por lo que cualquier momento que oigas es un momento que puedes leer.

Si un bucle supera las tres comprobaciones de continuidad y suena ininterrumpido, se trata de un bucle. Si se oyen chasquidos, vuelve al paso 4 con un intervalo más estrecho.

## 7. Controlarlo con el teclado

Cada comando tiene una combinación de teclas. `?` abre **Atajos de teclado**, donde se enumeran todos los comandos por categorías junto con su combinación actual; los cambios en las combinaciones surten efecto de inmediato, y si una combinación ya está en uso en un ámbito que se solapa, se rechaza en lugar de ser «robada» sin previo aviso.

`Cmd/Ctrl+K` abre la paleta de comandos: todos los comandos, incluidas las herramientas que aún no hayas abierto, se ejecutan desde una sola búsqueda.

## 8. Comparar, exportar, conservar

**Comparar.** Una comparación consiste en utilizar el mismo analizador en dos **proyectos**, cada uno con su propia ventana, filtro y opciones ([007](007_compare.md)). Abre la segunda grabación en su propia ventana y, a continuación, haz clic con el botón derecho del ratón en la pestaña del analizador → **Comparar con…**. Lee primero la etiqueta: cuando pone **Alineado** y la barra de aviso está en silencio, la diferencia es una variación en el sonido. Cuando las cuadrículas difieren, los filtros difieren o las ventanas apenas se solapan, solo se trata de un indicador.

![Una comparación, con su delta y sus matizaciones](../assets/007-compare.png)

**Exportar los datos.** Cada pestaña del analizador exporta *JSON* (una envoltura autodescriptiva), *CSV* (una matriz más un archivo adjunto de metadatos), el gráfico como *PNG* o **Exporta todos los análisis abiertos** a una sola carpeta ([009](009_projects.md)). La pestaña de actividad **Exportar** guarda la propia ventana de análisis —formato, profundidad, canales y, opcionalmente, a través del gráfico de filtro— y nunca modifica la fuente, el conmutador ni la ventana.

**Guarda el proyecto.** `Cmd/Ctrl+S` escribe un archivo `.heyl`: el código fuente y su modo de almacenamiento, los gráficos, los parámetros y las opciones de cada herramienta, la ventana, las anotaciones, las pestañas abiertas y cualquier comparación guardada. Si lo abres más tarde, la sesión estará tal y como la dejaste.

## La película, de Mark

| Mark | Portadas |
| --- | --- |
| 0:00 | La portada, luego la ventana, la fuente y la pregunta |
| 0:35 | Características: espectro, espectrograma, intensidad sonora, tono, tempo |
| 1:13 | Una tabla de ajustes compartidos |
| 1:22 | Límites exactos, historial de ventanas, zoom, menú contextual |
| 1:57 | Anotaciones: la nota y sus valores fijos |
| 2:15 | Comprueba que la costura esté alineada, tenga el brillo adecuado y la inclinación correcta |
| 2:42 | Escuchar, desplazamiento, atajos, la paleta de comandos |
| 3:17 | Comparar, exportar los datos, exportar el audio, guardar el proyecto |

## Avanzado: las claves que utiliza este pase

| Clave | ¿Es así? |
| --- | --- |
| `0` / `Z` / `=` / `-` | Ajustar a la fuente / ajustar a la ventana / acercar / alejar |
| `[` / `]` | Establecer el inicio y el final del fragmento en el indicador de reproducción |
| `PageUp` / `PageDown` | Ventana de análisis anterior / siguiente |
| `Space` / `Shift+Space` | Reproducir o pausar / detener |
| `L` / `F` | Repetir la ventana / seguir el indicador de reproducción |
| `N` / `E` | Añadir una anotación en el indicador de reproducción / editar la seleccionada |
| `Cmd/Ctrl+Enter` | Guardar una anotación o analizar la seleccionada |
| `?` / `Cmd/Ctrl+K` | Atajos de teclado / paleta de comandos |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Guardar / Deshacer |

## Con un agente

El mismo turno, una llamada por movimiento. Empieza con poco y ve subiendo solo cuando el resumen no sea suficiente:

```text
get_state          { }                                      # source, window, params, mode
set_analysis_window { start: 60.0, end: 91.2 }
run_analysis       { tool: "spectrum", summaryOnly: true }
run_analysis       { tool: "spectralCentroid", summaryOnly: true }
run_analysis       { tool: "pitchPyin", summaryOnly: true }
create_annotation  { time: 60.0, tool: "spectralCentroid", title: "Seam, brightness",
                     body: "First and last centroid agree within the window." }
preview            { start: 60.0, end: 91.2, loop: true }
compare_analysis   { tool: "spectrum", with: "reference-1", summaryOnly: true }
export_analysis    { tool: "spectrum", format: "json", path: "out/spectrum.json" }
save_project       { path: "pass.heyl" }
```

Un agente obtiene la misma ventana, los mismos ajustes y los mismos números, y debe informar de la ventana que ha medido, ya que una lectura sin su ventana no constituye una prueba. La referencia para toda la superficie es [la habilidad del agente](audio-analysis/SKILL.md).

## Desde la línea de comandos

Las partes de un pase que no necesitan ventana ni altavoz se limpian de forma ordenada:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

La reproducción y la imagen del gráfico permanecen en la aplicación: un lote no debe depender de un dispositivo, y un archivo PNG necesita un lienzo.

## En cada capítulo se profundiza en el tema

| Se busca | Capítulo |
| --- | --- |
| Las secciones, las pestañas y las ventanas emergentes de la ventana | [001](001_shell.md) |
| Archivos, capturas, renderizados de sintetizador, modos de almacenamiento | [002](002_sources.md) |
| La ventana, las filas, el clic, el zoom | [003](003_timeline.md) |
| Gráficos de filtros y sintetizadores, DOT | [004](004_graphs.md) |
| Cada analizador y en qué casos no es la herramienta adecuada | [005](005_analyzers.md) |
| Anotaciones, intervalos, el rastro congelado | [006](006_annotations.md) |
| A/B, alineación, cuando se encuentra un delta | [007](007_compare.md) |
| Transporte, velocidad, reencuadernación | [008](008_preview.md) |
| El archivo `.heyl`, deshacer, cada exportación | [009](009_projects.md) |
| Temas, actualizaciones, el registro | [010](010_appearance_and_log.md) |
| Cuando algo sale mal | [011](011_errors.md) |

Volver al [índice del manual](README.md)
