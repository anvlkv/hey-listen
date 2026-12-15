---
slug: 004-graphs
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 004 — Da forma al sonido

**En resumen.** Hay dos editores de gráficos que modifican el audio: **Filter** procesa la señal de origen antes de que llegue a cualquier analizador, y **Synth** genera una señal propia. Ambos están compuestos por los mismos nodos y comparten el mismo formato de texto.

![Una cadena de filtros: entrada, modelado del tono, espacio y un limitador](../assets/004-filter.png)

## Crea una cadena

1. Abre **Gráficos** en la barra de actividades y selecciona **Filtro** o **Synth**.
2. Añadir un nodo: busca en la paleta, haz clic en él o arrástralo hasta el lienzo. Si sueltas un nodo **sobre un cable**, se insertará entre los dos nodos.
3. Conecta los nodos arrastrando desde un puerto etiquetado a otro. Los puertos incompatibles se rechazan en lugar de conectarse.
4. Ajusta los parámetros de un nodo en su ficha. Su menú contextual restablece el nodo.
5. Pulsa **Diseño** si el gráfico se ha desplazado; el lienzo se ajustará automáticamente al resultado.

![La paleta, donde se puede buscar cada tipo de nodo](../assets/004-palette.png)

Para escuchar y medir la señal filtrada, activa la opción **Filtro** en la barra de herramientas de la línea de tiempo. Mientras esté activada, todos los analizadores, la vista previa y la forma de onda mostrarán la señal procesada; comparando las dos formas de onda podrás comprobar el resultado obtenido.

En el caso de un sintetizador, el gráfico es solo la receta: abre **Fuentes**, selecciona **Sintetizador (gráfico)**, establece la **Duración** y pulsa **Renderizar**. Consulta [Abrir, grabar o sintetizar una fuente](002_sources.md).

## Anidar un subsistema

Un gráfico puede anidar otro gráfico. El nodo anidado muestra una miniatura; ábrelo en su propia pestaña para editarlo y el nodo principal se actualizará a medida que lo hagas. Utiliza un subsistema cuando una cadena forme parte de otra —un envío de reverberación, una voz de batería, una etapa de tono compartida— en lugar de copiar sus nodos en cada patch.

![Un subsistema anidado con un punto de toma de señal](../assets/004-subsystem.png)

## Avanzado: salidas, tablas y DOT

- **Varias salidas.** Conecta cada rama a su propio nodo `Output`. Cada salida es un canal independiente, representado como un carril propio, por lo que un filtro puede mostrar, por ejemplo, tres bandas una al lado de la otra. Los nodos `Input` del gráfico eligen el canal *de origen* que lee cada rama.
- **Snoop.** Añade un nodo `snoop` para interceptar una señal y observar su nivel en tiempo real mientras ajustas el gráfico.
- **Tablas.** Los nodos de tabla (tablas de ondas, secuencias de notas) incluyen sus filas en el gráfico y se editan o importan en su propia pestaña.
- **Su propia ventana.** Haz clic con el botón derecho del ratón en la pestaña del gráfico y selecciona **«Mostrar en ventana separada»** para editarlo en un lienzo más grande junto al Workbench. Se trata del mismo gráfico en ambos lugares.
- **Formato de texto.** La opción **Exportar** genera un archivo DOT; la opción **Importar** lo lee. El mismo texto controla tanto la CLI como un agente, por lo que un parche puede salir de la aplicación y volver sin cambios, incluidos los sistemas anidados y las tablas que contienen.

| Clave | ¿Es así? |
| --- | --- |
| `Cmd/Ctrl+Enter` | Renderizar el sintetizador desde una pestaña de gráficos |

Las opciones «Deshacer» y «Rehacer» se aplican a la edición de un gráfico junto con el resto del proyecto; consulta [Conservar, deshacer y extraer los datos](009_projects.md).

## Con un agente

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

Una cadena DOT es la forma canónica en ambos sentidos: leer un gráfico, editar el texto y volver a enviarlo. `list_nodes` y `get_node` proceden de la misma tabla que leen tanto el analizador como el editor, por lo que el nombre de puerto que ve un agente es el mismo que acepta la aplicación.

## Desde la línea de comandos

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` en `analyze` y `synth` aplica un gráfico para esa ejecución; en `project` se guarda en el archivo, junto con su estado (aplicado u omitido).

Siguiente: [Medir el contenido de la ventana](005_analyzers.md)
