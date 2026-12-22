---
slug: 001-shell
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 001 — Orientarse en la ventana

**En resumen.** Una grabación, una pantalla. Las regiones permanecen fijas, por lo que basta con aprenderlas una vez para luego ir directamente a la parte que necesite. Solo el Workbench está organizado en pestañas.

![La ventana completa, con el espectrograma de la ventana enmarcada abierta](../assets/001-shell.png)

## Lea la ventana, región por región

1. **Barra de herramientas** (parte superior). El nombre del proyecto y sus flechas anterior/siguiente, los parámetros de análisis compartidos, la vista previa de la salida (ganancia, nivel, dispositivo), Apariencia, MCP y el botón de activación/desactivación de Anotaciones.
2. **Barra de actividades** (extremo izquierdo). Una pestaña por sección de análisis: *Dominio del tiempo*, *Espectral*, *Tono/melodía*, *Ritmo/tempo*, *Intensidad sonora*, *Percepción*; y, a continuación, *Gráficos*. Las opciones **Fuentes** y **Exportar** aparecen fijas en la parte inferior.
3. **Barra lateral**. El contenido de la actividad seleccionada: entradas de herramientas con función de búsqueda, los editores de gráficos, los controles de código fuente o la exportación de audio.
4. **Workbench** (centro). El área más grande. Los analizadores y los editores de gráficos se abren aquí en forma de pestañas, y solo aquí.
5. **Anotaciones** (a la derecha). Las notas que incluye este proyecto. Puede ocultarlas desde la barra de herramientas.
6. **Línea de tiempo** (parte inferior). La forma de onda, la ventana de análisis y el control de reproducción. Permanece abierta desde el principio, con un marcador de posición hasta que llega una fuente.

Al seleccionar la pestaña de la barra de actividades que ya está visible, la barra lateral **se contrae** y cede su ancho al Workbench. «Fuentes» y «Exportar» son vistas de la barra lateral, no regiones independientes: se sitúan donde estaría la lista del analizador.

Si solo va a recordar una cosa: la **ventana de análisis** de la línea de tiempo determina lo que mide cada herramienta abierta. [Plantee la pregunta en la línea de tiempo](003_timeline.md) trata de elegir una.

## Avanzado: diseño y teclas

- Arrastre los separadores para cambiar el tamaño. Cada región mantiene un tamaño mínimo, por lo que la línea de tiempo nunca puede arrastrarse fuera por completo.
- Vuelva a abrir, reordene, divida, una o separe una pestaña de su barra de pestañas. Un analizador separado sigue siendo la misma vista del mismo proyecto.
- **Pestañas (n)**, en la esquina superior derecha del Workbench, muestra todas las pestañas y permite buscarlas, lo que resulta más eficaz que tener que buscar un título truncado.
- Haga clic con el botón derecho del ratón en una pestaña para acceder a sus acciones: *Comparar con…*, *Abrir en ventana independiente*, las opciones de exportación y *Cerrar pestaña*.
- Un pequeño punto en una pestaña de actividad indica que la búsqueda actual tiene resultados en una sección que no está visualizando.

| Clave | ¿ |
| --- | --- |
| `F6` / `Shift+F6` | Desplazar el foco a la región siguiente o anterior |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Pestaña siguiente / anterior del Workbench |
| `Cmd/Ctrl+1` … `9` | Active esa pestaña del Workbench |
| `Cmd/Ctrl+K` | Paleta de comandos: ejecute cualquier comando o abra cualquier herramienta |
| `?` | Atajos de teclado, incluidas las teclas fijas del menú nativo |
| `Cmd/Ctrl+Shift+F` | Céntrese en el cuadro de búsqueda de la barra lateral |

## Con un agente

Un agente se conecta a través del Protocolo de Contexto de Modelo (MCP) o trabaja desde la barra de chat dentro de la aplicación. Abra **AI** en la barra de herramientas y seleccione uno de los tres estados: **Desactivado**, **MCP** o **Agente**. **MCP** muestra el punto final en tiempo real y el JSON `mcpServers` que se puede copiar; dirija su cliente a `heylisten-mcp` (el puente hacia la aplicación en ejecución) o a `hey-listen-cli --mcp` (un servidor sin interfaz gráfica, sin ventana). **«Seguir esta ventana»** determina si una sesión puenteada controla esta ventana: si está activada, la interfaz de usuario realiza un seguimiento de cada llamada; si está desactivada, la sesión se ejecuta de forma independiente y nunca interactúa con el proyecto cargado. **«Agente»** activa el agente integrado —su configuración, las barras **Chat** e **Historial**, y el entorno de pruebas del espacio de trabajo—, tal y como se explica en [016](016_agent.md).

Un agente ve el mismo proyecto, no una copia del mismo. `get_state` indica la fuente, la ventana de análisis, los parámetros compartidos, las herramientas abiertas, así como el nombre y la ruta del proyecto, de modo que pueda orientarse antes de realizar cualquier cambio.

`open_tool` abre o selecciona una pestaña. En el «bridge», también puede **dividir** el Workbench, de modo que se puedan ver varios resultados uno al lado del otro en lugar de apilados:

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` cierra una; `list_projects` y `open_project_window` funcionan en todas las ventanas.

## Desde la línea de comandos

No hay ninguna ventana sin interfaz gráfica, por lo que no hay ningún diseño que gestionar. Utilice la CLI para buscar nombres y automatizar tareas en los archivos:

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Un proyecto creado con `--open-tool` restaura esas pestañas cuando la aplicación abre el archivo, lo que es lo más parecido a que un script configure el Workbench.

Siguiente: [Abrir, grabar o sintetizar una fuente](002_sources.md)
