---
slug: 001-shell
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 001 — Familiarízate con la ventana

**En resumen.** Una grabación, una pantalla. Las regiones permanecen fijas, así que las aprendes una vez y luego vas directamente a la parte que necesitas. Solo el Workbench está organizado en pestañas.

![La ventana completa, con el espectrograma de la ventana enmarcada abierto](../assets/001-shell.png)

## Lee la ventana, región por región

1. **Barra de herramientas** (parte superior). El nombre del proyecto y las flechas de anterior/siguiente, los parámetros de análisis compartidos, la vista previa del resultado (ganancia, nivel, dispositivo), «Apariencia», MCP y el botón para activar o desactivar las anotaciones.
2. **Barra de actividades** (en el extremo izquierdo). Una pestaña por cada sección del analizador: *Dominio temporal*, *Espectral*, *Tono / melodía*, *Ritmo / tempo*, *Intensidad sonora*, *Percepción*; y, a continuación, *Gráficos*. **Fuentes** y **Exportar** aparecen fijas en la parte inferior.
3. **Barra lateral**. El contenido de la actividad seleccionada: entradas de herramientas en las que se pueden realizar búsquedas, los editores de gráficos, los controles de código fuente o la exportación de audio.
4. **Workbench** (en el centro). Es el área más grande. Los analizadores y los editores de gráficos se abren aquí en forma de pestañas, y solo aquí.
5. **Anotaciones** (a la derecha). Las notas que incluye este proyecto. Puedes ocultarlas desde la barra de herramientas.
6. **Línea de tiempo** (parte inferior). La forma de onda, la ventana de análisis y el transporte. Permanece montada desde el principio, con un marcador de posición hasta que llega una fuente.

Al seleccionar la pestaña de la barra de actividades que ya está visible, la barra lateral **se contrae** y cede su ancho al Workbench. «Fuentes» y «Exportar» son vistas de la barra lateral, no regiones independientes: se sitúan donde estaría la lista del analizador.

Si solo vas a recordar una cosa: la **ventana de análisis** de la línea de tiempo determina qué mide cada herramienta abierta. [Formular la pregunta en la línea de tiempo](003_timeline.md) consiste en elegir una.

## Avanzado: diseño y teclas

- Arrastra los separadores para cambiar el tamaño. Cada región tiene un tamaño mínimo, por lo que la línea de tiempo nunca se puede arrastrar hasta desaparecer por completo.
- Vuelve a abrir, reordena, divide, une o separa una pestaña de su barra de pestañas. Un analizador separado sigue siendo la misma vista del mismo proyecto.
- **Pestañas (n)**, situada en la parte superior derecha del Workbench, muestra todas las pestañas y permite buscar en ellas, lo que es mucho mejor que tener que buscar un título truncado.
- Haz clic con el botón derecho del ratón en una pestaña para acceder a sus opciones: *Comparar con…*, *Abrir en ventana independiente*, las opciones de exportación y *Cerrar pestaña*.
- Una pequeño punto en la pestaña de actividades indica que la búsqueda actual tiene resultados en una sección que no estás viendo.

| Clave | ¿Es así? |
| --- | --- |
| `F6` / `Shift+F6` | Desplazar el foco a la región siguiente / anterior |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Siguiente / anterior: pestaña «Workbench» |
| `Cmd/Ctrl+1` … `9` | Activa esa pestaña de Workbench |
| `Cmd/Ctrl+K` | Paleta de comandos: ejecuta cualquier comando o abre cualquier herramienta |
| `?` | Atajos de teclado, incluidas las teclas fijas del menú nativo |
| `Cmd/Ctrl+Shift+F` | Seleccionar el cuadro de búsqueda de la barra lateral |

## Con un agente

Un agente se conecta a través del Protocolo de Contexto de Modelo (MCP). Abre **MCP** en la barra de herramientas y actívalo (**Enabled**); la ventana emergente muestra el punto final en tiempo real y muestra el JSON `mcpServers`. Dirige tu cliente a `heylisten-mcp` (el puente hacia la aplicación en ejecución) o a `hey-listen-cli --mcp` (un servidor sin interfaz gráfica, sin ventana). La opción **Seguir acciones del agente** determina si una sesión puenteada controla esta ventana: si está activada, la interfaz de usuario realiza un seguimiento de cada llamada; si está desactivada, la sesión se ejecuta de forma independiente y nunca interactúa con el proyecto cargado.

Un agente ve el mismo proyecto, no una copia del mismo. `get_state` le indica la fuente, la ventana de análisis, los parámetros compartidos, las herramientas abiertas, así como el nombre y la ruta del proyecto, para que pueda orientarse antes de realizar cualquier cambio.

`open_tool` abre una pestaña o la selecciona. En el puente, también permite **dividir** el Workbench, de modo que se puedan ver varios resultados uno al lado del otro en lugar de apilados:

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` cierra una; `list_projects` y `open_project_window` funcionan en todas las ventanas.

## Desde la línea de comandos

No hay ninguna ventana sin interfaz gráfica, por lo que no hay ningún diseño que gestionar. Utiliza la CLI para buscar nombres y automatizar tareas con archivos:

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Un proyecto creado con `--open-tool` restaura esas pestañas cuando la aplicación abre el archivo, lo que es lo más parecido a configurar el Workbench que puede hacer un script.

Siguiente: [Abrir, grabar o sintetizar una fuente](002_sources.md)
