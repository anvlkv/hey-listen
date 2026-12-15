---
slug: 009-projects
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 009 — Guardar, deshacer y extraer los datos

**En resumen.** Un proyecto consiste en una ventana, una fuente y un espacio de trabajo, y un archivo `.heyl` lo guarda todo. La función «Deshacer» permite retroceder por los pasos de edición; las exportaciones extraen la información en un formato que sigue indicando su origen.

![La barra de herramientas: el nombre del proyecto y el indicador de que no se ha guardado](../assets/009-project.png)

## Guarda y retrocede

1. **Guardar** (`Cmd/Ctrl+S`) guarda el proyecto; **Guardar como…** (`Shift+Cmd/Ctrl+S`) guarda una copia. El nombre que aparece en la barra de herramientas lleva un punto mientras haya trabajo sin guardar.
2. **Abrir proyecto…** (`Cmd/Ctrl+O`), **Abrir recientes** o abre el archivo desde tu sistema operativo. **Nuevo proyecto** (`Cmd/Ctrl+N`) se abre en blanco; **Nueva ventana** (`Shift+Cmd/Ctrl+N`) abre un segundo proyecto independiente.
3. Las flechas situadas junto al nombre del proyecto permiten pasar al proyecto anterior o al siguiente dentro de la misma carpeta (`Alt+Cmd/Ctrl+←/→`).
4. **Deshacer** (`Cmd/Ctrl+Z`) y **Rehacer** (`Shift+Cmd/Ctrl+Z`) permiten recorrer los cambios realizados en el proyecto. Dentro de un campo de texto, se aplica en su lugar la función de deshacer propia de ese campo.

Un archivo `.heyl` contiene la fuente (con su modo de almacenamiento), los gráficos del filtro y del sintetizador, los parámetros compartidos y las opciones específicas de cada herramienta, la ventana de análisis, tus anotaciones, las pestañas de Workbench y cualquier comparación guardada, incluido el audio de referencia que necesitan dichas comparaciones.

## Extrae los datos

**Un análisis.** La ventana emergente **Exportar** en cualquier pestaña del analizador, y las mismas acciones en el menú de dicha pestaña:

![El menú de exportación de cada pestaña](../assets/009-export-menu.png)

- **Datos → JSON…** — un contenedor autodescriptivo: qué se ha ejecutado, en qué ventana y con qué configuración.
- **Datos → CSV…** — una matriz amplia, con un archivo complementario de metadatos (la casilla de selección lo controla).
- **Gráfico → PNG…** — el gráfico tal y como se ha dibujado, con su tema y su nivel de zoom.
- **Copiar CSV**: copia la misma matriz al portapapeles.
- **Exportar todos los análisis abiertos…** — un archivo por cada herramienta abierta, a una carpeta.

**El audio de la ventana.** La pestaña de actividades **Exportar** guarda la ventana de análisis como un archivo.

![La barra de exportación de audio](../assets/009-export.png)

Elige **Formato** (WAV, FLAC, AIFF), **Profundidad** (cualquier profundidad que admita el formato) y **Canales** (todos, una mezcla mono o un solo canal —con el filtro aplicado, las salidas del gráfico—). **Aplicar el gráfico de filtro** procesa la exportación a través de tu filtro, independientemente del selector de filtro de la línea de tiempo. La exportación nunca modifica la fuente, el selector ni la ventana, y se guardan en memoria el último formato y la última profundidad utilizados.

La exportación de datos también funciona sin ventana; para la imagen del gráfico y el audio se necesita la aplicación.

## Avanzado: versiones, enlaces y dos ventanas

- **Los archivos más antiguos** se abren con normalidad y se actualizan al abrirlos; la barra de herramientas muestra `upgraded from vN` hasta que guardes el archivo, momento en el que se guarda la versión actual.
- **Un enlace perdido** abre el proyecto con una línea de tiempo vacía y un cuadro de diálogo para volver a localizar el archivo; al guardar un enlace no resolvible, se ofrece la opción de incrustar el audio que aún se encuentra en la memoria.
- **Dos proyectos a la vez** son totalmente independientes: tienen su propio código fuente, ventana, pestañas y ventanas emergentes. Una herramienta que se ha abierto en una ventana emergente pertenece al proyecto que la ha abierto.
- **Al sustituir el archivo original** se inicia un nuevo historial de deshacer, ya que las ediciones anteriores corresponden a un audio que ya no existe.
- Al cerrar un proyecto con trabajo sin guardar, se muestra primero un mensaje de aviso.

| Clave | ¿Es así? |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Guardar / Guardar como |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Abrir proyecto / Nuevo proyecto |
| `Shift+Cmd/Ctrl+N` | Nueva ventana |
| `Alt+Cmd/Ctrl+←` / `→` | Proyecto anterior / siguiente de la carpeta |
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

Una opción interactiva **Guardar** conserva las pestañas abiertas y las comparaciones guardadas. Un comando sin ventana `save_project` escribe lo que se le pase: la fuente y su almacenamiento, la configuración, las anotaciones y las pestañas que hay que restaurar; no hay ningún diseño que escribir sin una ventana.

## Desde la línea de comandos

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

La CLI escribe en el mismo contenedor que lee la aplicación, y `migrate` actualiza un archivo in situ (de forma incremental, atómica y con una copia de seguridad, salvo que se indique `--no-backup`). Por lo tanto, un proceso por lotes puede compilar proyectos, analizarlos y entregárselos a una persona para que los abra.

Siguiente: [Cambiar el aspecto, actualizar, leer el registro](010_appearance_and_log.md)
