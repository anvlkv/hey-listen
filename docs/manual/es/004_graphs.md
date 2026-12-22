---
slug: 004-graphs
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 004 — Modele el sonido

**En resumen.** Dos editores de gráficos modifican el audio: **Filter** procesa la señal de origen antes de que ningún analizador la detecte, y **Synth** genera una señal propia. Ambos se construyen a partir de los mismos nodos y comparten el mismo formato de texto.

![Una cadena de filtros: entrada, modelado del tono, espacio y un limitador](../assets/004-filter.png)

## Cree una cadena

1. Abra **Gráficos** en la barra de actividades y seleccione **Filtro** o **Synth**.
2. Añada un nodo: busque en la paleta, haga clic en él o arrástrelo hasta el lienzo. Al soltar un nodo **sobre un cable**, este se inserta entre los dos nodos.
3. Conecte los nodos arrastrando desde un puerto etiquetado a otro. Los puertos incompatibles se rechazan en lugar de conectarse.
4. Ajuste los parámetros de un nodo en su ficha. Su menú contextual restablece el nodo.
5. Pulse **Disposición** si el gráfico se ha desplazado; el lienzo se ajustará automáticamente al resultado.

![La paleta, donde se puede buscar cada tipo de nodo](../assets/004-palette.png)

Para escuchar y medir la señal filtrada, active **Filter** en la barra de herramientas de la línea de tiempo. Mientras esté aplicado, todos los analizadores, la vista previa y la forma de onda leen la señal procesada; la comparación de las dos formas de onda le permite comprobar el resultado del gráfico.

En el caso de un sintetizador, el gráfico es solo la receta: abra **Fuentes**, seleccione **Synth (gráfico)**, establezca la **Duración** y pulse **Renderizar**. Consulte [Abrir, grabar o sintetizar una fuente](002_sources.md).

## Anidar un subsistema

Un gráfico puede anidar otro gráfico. El nodo anidado muestra una miniatura; ábralo en su propia pestaña para editarlo, y el nodo principal se actualizará a medida que lo haga. Utilice un subsistema cuando una cadena deba integrarse dentro de otra —un envío de reverberación, una voz de batería, una etapa de tono compartida— en lugar de copiar sus nodos en cada patch.

![Un subsistema anidado con un «snoop tap»](../assets/004-subsystem.png)

## Avanzado: salidas, tablas y DOT

- **Varias salidas.** Conecte cada rama a su propio nodo `Output`. Cada salida constituye su propio canal, representado como un carril independiente, por lo que un filtro puede mostrar, por ejemplo, tres bandas una al lado de la otra. Los nodos `Input` del gráfico eligen el canal *fuente* que lee cada rama.
- **Snoop.** Añada un nodo `snoop` para interceptar una señal y observar su nivel en tiempo real mientras ajusta el gráfico.
- **Tablas.** Los nodos de tabla (tablas de ondas, secuencias de notas) incluyen sus filas en el gráfico y se editan o importan en su propia pestaña.
- **Su propia ventana.** Haga clic con el botón derecho del ratón en la pestaña del gráfico y seleccione **Separar en ventana** para editar un lienzo de gran tamaño junto al Workbench. Se trata del mismo gráfico en ambos lugares.
- **El texto como formato.** **Exportar** genera un archivo DOT; **Importar** lo lee de nuevo. El mismo texto controla la CLI y un agente, por lo que un parche puede salir de la aplicación y volver sin cambios —incluidos los sistemas anidados y las tablas que contienen—.

| Clave | ¿ |
| --- | --- |
| `Cmd/Ctrl+Enter` | Visualice el sintetizador desde una pestaña de gráfico |

Las funciones «Deshacer» y «Rehacer» se aplican a la edición de un gráfico junto con el resto del proyecto; consulte [Conservar, deshacer y extraer los datos](009_projects.md).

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

Una cadena DOT es la forma canónica en ambas direcciones: leer un gráfico, editar el texto y volver a enviarlo. `list_nodes` y `get_node` proceden de la misma tabla que leen tanto el analizador como el editor, por lo que un nombre de puerto que ve un agente es un nombre de puerto que la aplicación acepta.

## Desde la línea de comandos

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` en `analyze` y `synth` aplica un gráfico para esa ejecución; en `project` se guarda en el archivo, junto con su estado de aplicación o omisión.

Siguiente: [Mida lo que contiene la ventana](005_analyzers.md)
