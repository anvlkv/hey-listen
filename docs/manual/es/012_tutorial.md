---
slug: 012-tutorial
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 012 — Realice un análisis de principio a fin

**En resumen.** Cada uno de los capítulos aborda una zona de la ventana. Este capítulo los ordena de la siguiente manera: una grabación, una pregunta, una pasada —describa de qué se trata el sonido, delimite la parte relevante, caracterícela, compruebe el bucle con más de una herramienta, anote las pruebas, escuche, compare y extraiga los datos—.

Se trata de la versión escrita del vídeo anterior, y cada pantalla que aparece en él se ha grabado desde la aplicación. Siga estos pasos en el proyecto de ejemplo y los números de una imagen coincidirán con los de la siguiente.

![La ventana de análisis del ejemplo, medida mediante el espectro](../assets/005-spectrum.png)

## La estructura de una pasada

Cinco pasos, que se repiten hasta que se responda a la pregunta:

| Mover | Pregunta a la que responde | Donde |
| --- | --- | --- |
| **Pregunte** | ¿Qué es lo que debo escuchar? | su propia mente, entonces [003](003_timeline.md) |
| **Enmarcar** | ¿Qué parte de la grabación constituye la pregunta? | la ventana de análisis |
| **Medir** | ¿Qué indican los números sobre esa parte? | los analizadores |
| **Comprobar** | ¿Coinciden dos lecturas independientes? | una segunda herramienta y, a continuación, su oído |
| **Mantenga** | ¿Qué quiero poder mostrar más adelante? | anotaciones, el proyecto, una exportación |

Un análisis no es un proceso lineal: una comprobación que falla le hace volver atrás para enmarcar una ventana diferente, y un encuadre que no puede defender le hace volver atrás para plantear una pregunta más concreta.

## 1. Describa de qué sonido se trata

Abra una fuente —un archivo, una captura o una reproducción de sintetizador ([002](002_sources.md)). Antes de medir nada, compruebe el panel «Fuentes»: el nombre del archivo, la frecuencia de muestreo, el número de canales y cómo se guardará el audio al guardar (**incrustado** en el archivo `.heyl` o **vinculado** a la ruta).

Dos factores determinan el significado del resto de los números. La frecuencia de muestreo establece la frecuencia más alta que se le permite percibir. El número de canales determina si se analiza un canal individual o la mezcla final. Una grabación que no pueda describir en una sola línea es una grabación que interpretará erróneamente.

## 2. Plantee la pregunta

La línea de tiempo contiene la grabación completa; la banda sombreada es la **ventana de análisis**, y es la única parte que cualquier herramienta puede medir ([003](003_timeline.md)).

![La línea de tiempo, la ventana y la barra de canales](../assets/003-timeline.png)

1. Arrastre el cursor por la forma de onda para seleccionar, del mismo modo que selecciona texto; arrastre un borde para ajustar.
2. O introduzca límites exactos: el lápiz situado junto a la lectura abre **Inicio**, **Fin** y **Duración**.
3. Las flechas situadas junto a ella permiten avanzar y retroceder por las ventanas recientes, por lo que comparar los posibles marcos resulta sencillo.

El ejemplo de la película abarca **1:00.00 → 1:31.20**: un bucle de 31,2 segundos de un preludio de Grieg. Lo suficientemente breve como para escucharlo dos veces, lo suficientemente largo como para contener una frase.

**El zoom no equivale a un encuadre.** Desplácese para hacer zoom, pulse `0` para ajustar la fuente y `Z` para ajustar el zoom a la ventana. El zoom cambia lo que ve, nunca lo que se mide.

## 3. Caracterícelo

Empiece por lo general y luego vaya concretando. Cada una de estas respuestas aborda una pregunta diferente sobre la misma ventana, y todas ellas comparten una misma cuadrícula de ajustes.

| Herramienta | Le indica | Esté atento a |
| --- | --- | --- |
| *Espectro* | ¿Qué frecuencias transportan energía en toda la ventana? | El tiempo medio de ausencia |
| *Espectrograma* | dónde se desplaza esa energía y dónde se acumula | El brillo no es lo mismo que el volumen |
| *Intensidad sonora (momentánea)* | el «push» y el «pull», en LUFS | No necesita calibración para ser significativo. |
| *Tono (pYIN)* | Lo fundamental en una sola línea | En el caso de los acordes densos, en su mayoría no indica ningún tono |
| *Tempo* / *Inicios* | el pulso y dónde se producen los ataques | Lea el nivel de confianza antes del número |

Abra una herramienta de la sección en la barra de actividades o busque en la barra lateral por palabra clave —«brillo» encuentra *centroide espectral*. Una herramienta se abre una sola vez: al hacer clic en ella de nuevo, se activa su pestaña.

**Lea primero la línea que aparece debajo del título del gráfico.** En ella se indican el pico, los ajustes realmente utilizados y el recuento de fotogramas. Si estos datos no se corresponden con lo que esperaba, el gráfico aún no responde a su pregunta.

![Los parámetros de análisis compartidos, que lee cualquier herramienta abierta](../assets/005-params.png)

**Una sola cuadrícula.** Barra de herramientas → controles deslizantes: **Tamaño de la FFT**, **Salto / solapamiento**, **Ventana**, **Frecuencia de análisis**, **Solapamiento aleatorio**, **Rango de frecuencias**, además de los parámetros del modelo. Al editar uno de ellos, se vuelven a ejecutar todas las herramientas abiertas, ya que describen la misma señal. El botón **Parámetros** de cada herramienta contiene opciones que pertenecen exclusivamente a esa medición —una puerta en dB, un umbral YIN— y nunca afecta a ninguna otra herramienta.

## 4. Formule la pregunta de manera específica

Una vez que sepa aproximadamente dónde cambia el sonido, deje de navegar: escriba en la ventana. Cada herramienta abierta se vuelve a ejecutar únicamente en ese tramo, y su gráfico se reajusta en lugar de mostrar una vista obsoleta.

La línea de tiempo también permite realizar acciones directamente en ella: haga clic con el botón derecho del ratón en la forma de onda para seleccionar *Establecer el inicio de la ventana aquí*, *Establecer el final de la ventana aquí*, *Añadir una anotación aquí*, *Ventana: fuente completa*, *Acercar a la ventana*, *Ajustar todo* y *Ajustar a la cuadrícula y a los marcadores*.

![El menú contextual de la línea de tiempo](../assets/003-menu.png)

La función **Ajustar** está desactivada por defecto. Actívela cuando desee que un controlador se sitúe sobre la cuadrícula de la regla o un marcador; déjela desactivada cuando desee el fotograma exacto al que ha arrastrado.

**A continuación, cree un bucle.** Un bucle solo es un bucle si sus dos extremos coinciden. Tres lecturas, tres herramientas:

| Compruebe | Herramienta | ¿Qué lo delataría? |
| --- | --- | --- |
| Nivel | *Marco RMS* | Los primeros y últimos fotogramas de la envolvente difieren en nivel |
| Brillo | *Centroide espectral* | El centroide salta en Hz a lo largo de la unión |
| Tono | *Tono (pYIN)* | los cambios fundamentales, o bien no se informa de ellos, en un extremo |

`frameRms` muestra detalles a nivel de muestra solo en una ventana corta: una ventana de 31 segundos amplía el intervalo a milisegundos, por lo que debe utilizarse como una envolvente, no como un medidor con precisión de muestra. En una fuente polifónica, una pista de tono que no registra nada es una respuesta veraz, no un fallo.

## 5. Anote las pruebas

Una **anotación** es su nota adjunta a un momento o un intervalo, con los valores y ajustes que la generaron congelados en su interior ([006](006_annotations.md)).

![Una anotación seleccionada, dibujada en la línea de tiempo y en todos los gráficos basados en el tiempo](../assets/006-annotations.png)

1. Pulse `N` para añadir uno en el indicador de reproducción, o utilice **+** en la barra lateral, en la barra de herramientas de la línea de tiempo o al hacer clic con el botón derecho en un gráfico.
2. Escríbalo en Markdown; la primera línea se convertirá en el título.
3. Pulse `Cmd/Ctrl+Enter` para guardar. Al escribir una nota, la ventana ni el indicador de reproducción se desplazan.
4. Selecciónelo para verlo representado en el carril, en la banda de anotaciones de la línea de tiempo y en todos los gráficos basados en el tiempo a la vez.

La instantánea congelada es lo importante. Si cambia la FFT más tarde o vuelve a ejecutar la herramienta, la ficha conserva lo que vio; cuando la lectura en tiempo real se desvía, se muestra tachada junto a la congelada.

## 6. Escuche

Los números reducen el número de candidatos; el oído decide ([008](008_preview.md)).

- `Space` reproduce la ventana de análisis en bucle; `Shift+Space` detiene la reproducción y mantiene el indicador de reproducción.
- `L` activa o desactiva el bucle, `F` sigue el indicador de reproducción y la lectura de la posición es `playhead / source duration`.
- Reduzca la velocidad en la ventana emergente de velocidad: la escala es logarítmica, y la velocidad cambia lo que se oye, nunca lo que se mide.
- El indicador de reproducción compartido se dibuja en cada gráfico basado en el tiempo, de modo que un momento que se escucha es un momento que se puede leer.

Si un bucle supera las tres comprobaciones de continuidad y suena ininterrumpido, se trata de un bucle. Si se detecta un clic, vuelva al paso 4 con una ventana más estrecha.

## 7. Controle el proceso mediante el teclado

Cada comando tiene una combinación de teclas. `?` abre **Atajos de teclado**, que enumera cada comando por categoría con su asignación actual; una reasignación surte efecto de inmediato, y una combinación de teclas ya utilizada en un ámbito que se solapa se rechaza en lugar de ser «robada» en silencio.

`Cmd/Ctrl+K` abre la paleta de comandos: todos los comandos, incluidas las herramientas que aún no haya abierto, se ejecutan desde una sola búsqueda.

## 8. Comparar, exportar, conservar

**Comparar.** Una comparación consiste en aplicar el mismo analizador a dos **proyectos**, cada uno con su propia ventana, filtro y opciones ([007](007_compare.md)). Abra la segunda grabación en su propia ventana y, a continuación, haga clic con el botón derecho del ratón en la pestaña del analizador → **Comparar con…**. Lea primero la insignia: cuando indique **Alineado** y la barra de avisos esté en silencio, la diferencia (delta) es una diferencia en el sonido. Cuando las cuadrículas difieren, los filtros difieren o las ventanas apenas se solapan, se trata únicamente de un indicador.

![Una comparación, con sus diferencias y sus salvedades](../assets/007-compare.png)

**Exporte la evidencia.** Cada pestaña del analizador exporta *JSON* (una envoltura autodescriptiva), *CSV* (una matriz más un archivo adjunto de metadatos), el gráfico como *PNG* o **Exportar todos los análisis abiertos** a una sola carpeta ([009](009_projects.md)). La pestaña de actividad **Exportar** guarda la propia ventana de análisis —Formato, Profundidad, Canales y, opcionalmente, a través del gráfico de filtros— y nunca modifica la fuente, el conmutador ni la ventana.

**Conserve el proyecto.** `Cmd/Ctrl+S` genera un archivo `.heyl`: la fuente y su modo de almacenamiento, los gráficos, los parámetros y las opciones específicas de cada herramienta, la ventana, las anotaciones, las pestañas abiertas y cualquier comparación guardada. Ábralo más tarde y la sesión estará tal y como la dejó.

## 9. Redacte el análisis

Cuando una pregunta requiera más de una lectura a la vez, coloque las herramientas en un **gráfico de análisis** ([014](014_analysis-graphs.md)). Abra **Gráficos → Gráfico de análisis**: el ejemplo predeterminado es un analizador de *espectro* que alimenta una transformada de Rhai, la cual a su vez alimenta un *gráfico de espectro*.

- La única paleta con pestañas contiene los tipos de nodos: **Analizadores** (agrupados por sección), **Código** (el tipo `rhai` y sus fragmentos) y **Resultados** (destinos de gráficos y **Exportar a archivo**). Los nodos se conectan puerto a puerto; cada puerto lleva una familia, y un destino de gráfico rechaza uno incompatible.
- El botón del lápiz de un nodo Rhai abre su pestaña **Código Rhai**: edite el script, pulse su propio botón **Ejecutar** y lea la salida `print` capturada en la **Consola** situada más abajo. En la ficha, los puertos se declaran por nodo, y un archivo `.rhai` puede sustituir al script en línea.
- **Ejecutar** calcula el gráfico, pero no abre los diagramas. Cada destino de diagrama es una entrada con nombre en la sección **Resultados** de la barra lateral de gráficos —o en **Abrir diagrama** en el nodo— y se abre cuando usted lo solicite.

El gráfico se guarda en el archivo `.heyl` junto con el resto de la pasada, y DOT es el mismo gráfico para un agente (`get_graph`, `set_analysis_graph`, `run_analysis_graph`).

## La película, de Mark

| Mark | Portadas |
| --- | --- |
| 0:00 | Cubra primero la ventana, luego la fuente y, por último, la pregunta. |
| 0:35 | Caracterizar: espectro, espectrograma, volumen, tono, tempo |
| 1:13 | Una cuadrícula de ajustes compartidos |
| 1:22 | Límites exactos, historial de la ventana, zoom, menú contextual |
| 1:57 | Anotaciones: la nota y sus valores fijos |
| 2:15 | Compruebe la transición en cuanto a nivel, brillo y tono |
| 2:42 | Escuchar, transportar, atajos, la paleta de comandos |
| 3:17 | Compare, exporte los datos, exporte el audio y guarde el proyecto |
| 3:51 | Elabore el gráfico de análisis: nodos, la paleta con pestañas, la pestaña de código Rhai y un resultado |

## Avanzado: las claves que utiliza esta pasada

| Clave | ¿ |
| --- | --- |
| `0` / `Z` / `=` / `-` | Ajustar el contenido / ajustar a la ventana / acercar / alejar |
| `[` / `]` | Establezca el inicio y el final de la ventana en el indicador de reproducción |
| `PageUp` / `PageDown` | Ventana de análisis anterior / siguiente |
| `Space` / `Shift+Space` | Reproducir o pausar / detener |
| `L` / `F` | Repita la ventana / siga el indicador de reproducción |
| `N` / `E` | Añada una anotación en el indicador de reproducción / edite la seleccionada |
| `Cmd/Ctrl+Enter` | Guarde una anotación o analice la seleccionada |
| `?` / `Cmd/Ctrl+K` | Atajos de teclado / paleta de comandos |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Guardar / deshacer |

## Con un agente

La misma pasada, una llamada por movimiento. Empiece con lo básico y amplíe el alcance solo cuando el resumen no sea suficiente:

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

Un agente obtiene la misma ventana, los mismos ajustes y los mismos números —y debe informar de la ventana que ha medido, ya que una lectura sin su ventana no constituye una prueba—. La referencia para toda la superficie es [la habilidad del agente](audio-analysis/SKILL.md).

## Desde la línea de comandos

Las partes de una pasada que no requieren ventana ni altavoz se procesan de forma ordenada:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

La reproducción y la imagen del gráfico permanecen en la aplicación: un lote no debe depender de un dispositivo, y un PNG necesita un lienzo.

## En qué aspectos profundiza cada capítulo

| Se busca | Capítulo |
| --- | --- |
| Las regiones, pestañas y ventanas emergentes de la ventana | [001](001_shell.md) |
| Archivos, capturas, renderizados de sintetizador, modos de almacenamiento | [002](002_sources.md) |
| La ventana, las bandas, el ajuste automático y el zoom | [003](003_timeline.md) |
| Filtros y gráficos de sintetizador, DOT | [004](004_graphs.md) |
| Cada analizador y en qué casos no es la herramienta adecuada | [005](005_analyzers.md) |
| Anotaciones, rangos, el rastro congelado | [006](006_annotations.md) |
| A/B, alineación, cuándo existe una diferencia | [007](007_compare.md) |
| Transporte, velocidad, reasignación | [008](008_preview.md) |
| El archivo `.heyl`, deshacer, cada exportación | [009](009_projects.md) |
| Temas, actualizaciones, el registro | [010](010_appearance_and_log.md) |
| Cuando algo sale mal | [011](011_errors.md) |
| Nodos «Analyzer», «Rhai» y «chart» en un grafo tipado | [014](014_analysis-graphs.md) |

Volver al [índice del manual](README.md)
