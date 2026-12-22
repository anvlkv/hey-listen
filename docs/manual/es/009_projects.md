---
slug: 009-projects
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 009 — Conserve, deshaga y extraiga los datos

**En resumen.** Un proyecto consiste en una ventana, una fuente, un espacio de trabajo y un archivo `.heyl` que lo guarda todo. Se pueden deshacer los pasos de edición; las exportaciones conservan la información de origen de forma que se pueda identificar su procedencia.

![La barra de herramientas: el nombre del proyecto y su indicador de que no se ha guardado](../assets/009-project.png)

## Guarde y retroceda un paso

1. **Guardar** (`Cmd/Ctrl+S`) guarda el proyecto; **Guardar como…** (`Shift+Cmd/Ctrl+S`) guarda una copia. El nombre en la barra de herramientas aparece con un punto mientras haya trabajo sin guardar.
2. **Abrir proyecto…** (`Cmd/Ctrl+O`), **Abrir recientes** o abra el archivo desde su sistema operativo. **Nuevo proyecto** (`Cmd/Ctrl+N`) se inicia vacío; **Nueva ventana** (`Shift+Cmd/Ctrl+N`) inicia un segundo proyecto independiente.
3. Las flechas situadas junto al nombre del proyecto permiten pasar al proyecto anterior o al siguiente dentro de la misma carpeta (`Alt+Cmd/Ctrl+←/→`).
4. **Deshacer** (`Cmd/Ctrl+Z`) y **Rehacer** (`Shift+Cmd/Ctrl+Z`) permiten recorrer los pasos de edición del proyecto. Dentro de un campo de texto, se aplica en su lugar la función de deshacer propia de dicho campo.

Un archivo `.heyl` contiene el código fuente (con su modo de almacenamiento), los gráficos de filtro y síntesis, los parámetros compartidos y las opciones específicas de cada herramienta, la ventana de análisis, sus anotaciones, las pestañas de Workbench y cualquier comparación guardada —incluido el audio de referencia que dichas comparaciones requieran—.

## Extraiga los datos

**Un análisis.** La ventana emergente **Exportar** en cualquier pestaña del analizador, y las mismas acciones en el menú de dicha pestaña:

![El menú de exportación de cada pestaña](../assets/009-export-menu.png)

- **Datos → JSON…** — un contenedor autodescriptivo: qué se ejecutó, en qué ventana y con qué configuración.
- **Datos → CSV…** — una amplia matriz, con un archivo complementario de metadatos (la casilla de selección lo controla).
- **Gráfico → PNG…** — el gráfico tal y como se ha dibujado, con su tema y su nivel de zoom.
- **Copiar CSV**: la misma matriz al portapapeles.
- **Exporte todos los análisis abiertos…** — un archivo por cada herramienta abierta, a una carpeta.

**El audio de la ventana.** La pestaña de actividad **Exportar** guarda la ventana de análisis como un archivo.

![El panel de exportación de audio](../assets/009-export.png)

Seleccione **Formato** (WAV, FLAC, AIFF), **Profundidad** (cualquier profundidad que admita el formato) y **Canales** (todos, una mezcla mono o un solo canal —con el filtro aplicado, las salidas del gráfico—). **Aplicar el gráfico de filtro** procesa la exportación a través de su filtro, independientemente del selector de filtro de la línea de tiempo. La exportación nunca modifica la fuente, el selector ni la ventana, y se recuerdan el último formato y la última profundidad utilizados.

La exportación de datos también funciona sin una ventana; la imagen del gráfico y el audio requieren la aplicación.

## Avanzado: versiones, enlaces y dos ventanas

- **Los archivos más antiguos** se abren con normalidad y se actualizan al abrirlos; la barra de herramientas muestra `upgraded from vN` hasta que guarde, momento en el que se graba la versión actual.
- **Un enlace que falta** abre el proyecto con una línea de tiempo vacía y un cuadro de diálogo para volver a localizar el archivo; al guardar un enlace no resolvible, se ofrece la opción de incrustar el audio que aún se encuentra en la memoria.
- **Dos proyectos a la vez** son totalmente independientes: tienen su propio archivo fuente, ventana, pestañas y ventanas emergentes. Una herramienta que se abre en una ventana emergente pertenece al proyecto que la ha abierto.
- **Al sustituir el archivo de origen** se inicia un nuevo historial de deshacer, ya que las ediciones anteriores pertenecen a un audio que ya no está presente.
- Al cerrar un proyecto con trabajo sin guardar, se le preguntará primero si desea continuar.

| Clave | ¿Funciona? |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Guardar / Guardar como |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Abrir proyecto / Nuevo proyecto |
| `Shift+Cmd/Ctrl+N` | Nueva ventana |
| `Alt+Cmd/Ctrl+←` / `→` | Proyecto anterior / siguiente en la carpeta |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | Deshacer / Rehacer |

## Con un agente

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

Una función interactiva de **Guardar** conserva las pestañas abiertas y las comparaciones guardadas. Un `save_project` sin interfaz escribe lo que se le pasa: el código fuente y su almacenamiento, la configuración, las anotaciones y las pestañas que hay que restaurar; no hay diseño que escribir sin una ventana.

## Desde la línea de comandos

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

La CLI escribe en el mismo contenedor que lee la aplicación, y `migrate` actualiza un archivo in situ (de forma incremental, atómica y con una copia de seguridad, salvo que se especifique `--no-backup`). Por lo tanto, un proceso por lotes puede crear proyectos, analizarlos y entregárselos a una persona para que los abra.

A continuación: [Cambiar el aspecto, actualizar, leer el registro](010_appearance_and_log.md)
