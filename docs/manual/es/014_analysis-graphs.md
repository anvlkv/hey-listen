---
slug: 014-analysis-graphs
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 014 — Componer analizadores, código y gráficos

**En resumen.** Un **gráfico de análisis** integra las herramientas de este manual en un flujo de datos tipado: los nodos analizadores leen la fuente y la ventana, un nodo de código Rhai transforma sus resultados y un sumidero de gráficos traza un valor o un sumidero `export` escribe un archivo. Un gráfico se ejecuta en su totalidad, se guarda con el proyecto y es el mismo gráfico que un agente ejecuta como DOT.

![El gráfico de análisis: nodos de análisis, código Rhai y sumidero de gráficos](../assets/014-graph.png)

## Cree un gráfico

1. Abra **Gráficos** en la barra de actividades y seleccione **Gráfico de análisis**. Se abrirá un nuevo proyecto con el ejemplo predeterminado: un nodo analizador *Spectrum* que alimenta una transformación de ganancia Rhai, la cual a su vez alimenta un sumidero *Spectrum chart*.
2. Añada un nodo de la paleta con pestañas: **Analizadores** (agrupados por secciones de la barra lateral), **Código** (del tipo `rhai` más sus fragmentos, agrupados por categoría) o **Resultados** (todos los sumideros de gráficos y, a continuación, el sumidero *Exportar a archivo*). Haga clic en una entrada o arrástrela al lienzo.
3. Conecte los nodos arrastrando desde un puerto de salida a un puerto de entrada. Cada puerto está etiquetado con su **familia** (`spectrum`, `series`, `notes`, `scalar`, …); la leyenda de la parte inferior izquierda asigna la familia a un color y el eje a un patrón de línea. Un receptor de gráfico comprueba la familia y rechaza cualquier puerto incompatible; una entrada `rhai` o `export` acepta cualquier familia.
4. Abra los **Parámetros** de un nodo en su ficha para configurar la ventana opcional **Inicio** / **Fin**, los parámetros de análisis compartidos, las opciones propias de la herramienta y el formato de los resultados. Los valores de un nodo anulan los valores predeterminados del proyecto únicamente para ese nodo.
5. Pulse **Ejecutar** en la barra de herramientas. El gráfico realiza cálculos sobre la fuente y la ventana de análisis actuales; un gráfico sin sumidero de gráfico sigue ejecutándose, por lo que un gráfico de solo cálculo funciona. **Borrar** (el botón de la papelera) restablece el gráfico al ejemplo predeterminado.
6. Abra un gráfico desde la sección **Resultados** de la barra lateral de gráficos, o desde el botón **Abrir gráfico** de un nodo de salida. Run no abre los gráficos automáticamente.

![La pestaña «Rhai code», con su botón «Run» y su consola](../assets/014-rhai.png)

## Escriba un nodo Rhai

Un nodo `rhai` constituye el nivel de transformación en entorno aislado: filtra, remodela y deriva valores a partir de lo que produce un analizador. Su tarjeta gestiona los puertos y abre la pestaña de código.

- Los **puertos** se encuentran en la tarjeta. Añada, renombre y elimine **entradas**; añada, renombre y elimine **salidas**, seleccionando la **familia** y el **eje** de cada salida. El orden de las entradas es el orden de los parámetros del script; los índices de los puertos de salida siguen el orden alfabético de sus nombres.
- **Editar** (el botón del lápiz) abre la pestaña **Código Rhai** del nodo en Workbench. Contiene un editor a pantalla completa que ofrece los puertos de entrada declarados como sugerencias de autocompletado, su propio botón **Ejecutar**, un enlace a la **documentación de Rhai** en [`https://rhai.rs/book/`](https://rhai.rs/book/) y la **Consola** en la parte inferior.
- **Archivo de script.** Un nodo ejecuta un `script` en línea de forma predeterminada. El botón de carpeta selecciona en su lugar un archivo `.rhai` (relativo al directorio del proyecto); solo un nodo respaldado por un archivo muestra el campo de archivo, con botones para explorar o volver a un script en línea. `script` y `scriptFile` son mutuamente excluyentes.
- **Ejecución y consola.** La salida de `print` y `debug` se captura (se delimita) y se devuelve con la ejecución: la **Consola** de la pestaña de código muestra cada línea, y la ficha del nodo muestra la última.
- **Entorno de pruebas.** El motor desactiva `import` y `eval` y no registra funciones de host; un script no puede leer archivos. Cada ejecución está limitada en cuanto a operaciones, profundidad, cadenas, matrices y mapas. Además del núcleo del lenguaje, están disponibles los paquetes incluidos **rhai-sci** (estadística y álgebra lineal) y **rhai-rand** (números aleatorios). El subconjunto restringido, las reglas de las funciones de entrada y la forma de retorno aceptada por familia se encuentran en la habilidad `rhai`: [`.agents/skills/rhai/SKILL.md`](https://github.com/anvlkv/hey-listen/blob/main/.agents/skills/rhai/SKILL.md).

## Escriba o dibuje un resultado

- **Sumideros de gráficos**: cada renderizador de gráficos tiene un sumidero `viz:<kind>` (`viz:series`, `viz:spectrum`, `viz:spectrogram`, `viz:matrix`, `viz:events`, `viz:notes`, `viz:modulation`, `viz:waveform`, `viz:scalar`). Este dibuja el valor calculado en su propia pestaña, a la que se accede a través del nodo correspondiente al sumidero. Haga doble clic en el título de un sumidero para asignarle un nombre; dicho nombre constituirá su entrada **Resultados** y el título de su gráfico. Sus parámetros `xField` / `yField` / `colorField` anulan la asignación predeterminada del renderizador. Un gráfico conectado directamente a un analizador recibe el resultado completo, incluso cuando la propia configuración del analizador es compacta.
- **Exportar** (la entrada *Exportar a archivo* de la paleta de resultados) escribe su entrada en un archivo en lugar de dibujarla: `path` es una ruta absoluta o relativa al directorio del proyecto (se crean las carpetas que falten), y `format` es `json` o `csv`. Su entrada no tiene tipo, por lo que acepta el resultado moldeado de un analizador o el valor de un puerto Rhai.

## Avanzado: formato, texto y guardado

**Parámetros de los nodos analizadores.** Cada nodo analizador lleva, además de sus propias opciones de herramienta: `start` / `end` (segundos de la fuente; si se deja vacío, se utiliza la ventana del proyecto), los parámetros compartidos (`fftSize`, `hop` como fracción de `fftSize`, `randomizedOverlap`, `windowFn`, `channel`, `resampleTo`, `freqMinHz`, `freqMaxHz`), así como los parámetros de configuración que toma una llamada a MCP `run_analysis`:

- **Solo resumen** (`summaryOnly`) alimenta el mapa de resumen canónico en lugar de datos.
- **Incluir datos** (`includeData`) devuelve las matrices de resultados sin procesar en lugar de la vista previa compacta. Está desactivado por defecto, por lo que un nodo Rhai al que se le pasa un analizador ve estadísticas, no matrices; actívelo (y configure **Puntos máximos** para reducir los datos) antes de que un script lea `magDb` o `values`.
- **Puntuación máxima** (`maxPoints`) reduce el tamaño de las series y las matrices cuando se incluyen datos.
- **Eje** (`array` o `compact`) denota un eje temporal uniforme como «cada vez» o como `{ start, hop, length, end }`.

**Valores de Rhai.** El resultado moldeado de un analizador llega como un mapa o una matriz de Rhai sin formato; una entrada no conectada llega como la unidad `()`. Una salida devuelve el valor directamente; varias salidas devuelven un mapa con el nombre del puerto como clave. El valor devuelto se comprueba estructuralmente con respecto a la «Familia» declarada.

**DOT y el archivo del proyecto.** El gráfico forma parte del contenido del proyecto: se guarda en el archivo `.heyl` (`LAYOUT.graphs.analysis`) con las posiciones de sus nodos, y los pasos de deshacer/rehacer de sus ediciones se conservan junto con el resto del proyecto. DOT es el formato de texto canónico para el intercambio de datos y para un agente: `get_graph { graph: "analysis" }` lo lee y `set_analysis_graph` envía un gráfico editado. A diferencia de Filter y Synth, el editor de análisis no dispone de un botón propio de importación/exportación de DOT. La etiqueta de registro de un nodo multipuerto debe enumerar sus puertos en el orden de entradas y, a continuación, salidas, y el nombre de un puerto que comience con una letra cardinal debe ir entre comillas; utilice el esqueleto de `get_node` en lugar de intentar adivinarlo.

**Instale las habilidades del agente.** En el menú emergente **IA** de la barra de herramientas (con **MCP** seleccionado), la opción **Instalar habilidades** copia las habilidades `audio-analysis` y `rhai` incluidas en el paquete a una carpeta que usted elija, de modo que su agente disponga del mismo catálogo, las mismas convenciones de DOT y el mismo contrato Rhai que se describen en este capítulo. El agente integrado ya las incluye: en el modo **Agente**, compila, valida y ejecuta el mismo grafo de [Chat](016_agent.md).

## Con un agente

```text
get_graph          { graph: "analysis" }                  # canonical DOT, layout and spec
list_nodes         { graph: "analysis" }                  # analyzers, viz:* sinks, rhai, export
get_node           { graph: "analysis", kind: "rhai" }    # one kind and its DOT skeleton
set_analysis_graph { graphFile: "graph.dot" }             # install and validate (or graph: null)
run_analysis_graph { summaryOnly: true }                  # compute the installed graph
run_analysis_graph { graphFile: "graph.dot", includeData: true, maxPoints: 256 }
```

- `get_graph` devuelve DOT, el `spec` estructurado y el `layout` del editor (en la aplicación). `set_analysis_graph` valida los tipos, los parámetros, los puertos y los tipos de aristas durante la instalación, de modo que un gráfico no válido se rechaza antes de que se realice ningún cálculo.
- `run_analysis_graph` responde a `{ graph, window, params, nodes, rhai, visualizers, exports }`. `nodes` asigna cada identificador de analizador a su resumen (y a su resultado cuando se le solicita), `rhai` asigna cada identificador de nodo a sus puertos y al `console` capturado, `visualizers` asigna cada identificador de receptor a su valor, y `exports` informa de la ruta, el formato y los bytes de cada exportación.
- Los valores `summaryOnly` / `includeData` / `maxPoints` / `axis` de la llamada delimitan la respuesta, independientemente de la configuración propia de cada nodo. En el puente, al ejecutar un gráfico instalado también se muestran sus gráficos en la ventana; un `graph` de una sola ejecución no afecta a ninguna pestaña.
- Es preferible pasar `graphFile` para un gráfico DOT de varias líneas: un argumento de cadena JSON puede perder sus saltos de línea antes de que el analizador lo detecte.
- El agente integrado ejecuta las mismas llamadas —nodos analizadores, transformaciones `rhai`, sumideros `viz:*` y `export`— desde el canal «Chat»; véase [016](016_agent.md).

La descripción completa —tipos de nodos, reglas de puertos y etiquetas de registros, la envolvente y los aspectos a tener en cuenta— se encuentra en la referencia del agente: [Cómo manejar el motor de análisis](audio-analysis/SKILL.md), [Gráficos de análisis](audio-analysis/analysis-graphs.md), [Servidor MCP](audio-analysis/mcp.md) y [Gráficos de filtro y síntesis](audio-analysis/graphs.md) para las convenciones DOT compartidas.

## Desde la línea de comandos

La CLI por lotes aún no dispone de ningún comando para gráficos de análisis: `hey-listen-cli` ejecuta un analizador cada vez (`analyze`), y su comando `nodes` muestra el catálogo de filtros y sintetizadores. Para obtener un gráfico de análisis en un script o en un entorno de integración continua (CI), utilice el servidor MCP sin interfaz gráfica (`hey-listen-cli --mcp`) junto con `set_analysis_graph` y `run_analysis_graph`.

## Donde proceda

El gráfico de análisis reutiliza los mismos analizadores, ventana y parámetros compartidos que el resto de la aplicación; consulte [Medir el contenido de la ventana](005_analyzers.md), [Realizar un análisis de principio a fin](012_tutorial.md) y [Análisis avanzado: dividir las bandas y representar gráficamente la llamada](015_advanced_analysis.md) para ver un caso práctico. En cuanto a los gráficos de audio, consulte [Modifique el sonido](004_graphs.md).

Volver al [índice del manual](README.md)
