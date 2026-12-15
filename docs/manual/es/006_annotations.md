---
slug: 006-annotations
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 006 — Quédate con lo que encuentres

**En resumen.** Una **anotación** es una nota que añades a un momento o a un intervalo. Conserva lo que has visto —los números y los ajustes— para que ningún cambio posterior en el análisis pueda sobrescribir tus datos. Las notas detectadas en un resultado de tono o melodía son **segmentos de nota**, no anotaciones; esas son el resultado del analizador, no lo que tú has escrito.

![Una anotación seleccionada, dibujada en la barra y en la línea de tiempo](../assets/006-annotations.png)

## Aprovecha el momento

1. Añadir uno: el **+** en la barra de anotaciones, **Añadir una anotación aquí** al hacer clic con el botón derecho en la línea de tiempo, el **+** en la barra de herramientas de la línea de tiempo (junto al indicador de reproducción) o el mismo comando al hacer clic con el botón derecho en un gráfico.
2. Escríbelo en Markdown. La **primera línea se convierte en el título**, por lo que el texto sigue siendo fácil de leer de un vistazo.
3. Pulsa **Guardar** (o `Cmd/Ctrl+Enter`). Al escribir una nota, la ventana ni el indicador de reproducción se desplazan; estás grabando lo que ves, no lo estás modificando.
4. Haz clic en el título de una anotación para **seleccionarla**. Quedará resaltada en la barra lateral, en el carril de anotaciones de la línea de tiempo y en todos los gráficos basados en el tiempo, de modo que ese momento se pueda localizar en cualquier lugar.

![Editar una anotación existente en el mismo lugar](../assets/006-editor.png)

Cada ficha contiene la información a la que se refiere la nota: la herramienta (o *Línea de tiempo*) y el momento o intervalo. Una anotación con un intervalo se puede analizar como una ventana con un solo clic.

## Avanzado: valores congelados, rangos y el rastro

- **Valores congelados.** Una anotación en el gráfico almacena la lectura y los ajustes que la generaron. Si cambias la FFT o vuelves a ejecutar la prueba más tarde, la tarjeta conserva tu instantánea; cuando el valor en tiempo real difiere, se muestra tachado junto al valor congelado, de modo que la deriva queda visible en lugar de pasar desapercibida.
- **Intervalos.** Arrastra el cursor por la banda de anotaciones de la línea de tiempo o por la banda de un gráfico para marcar un intervalo. Sus extremos se pueden arrastrar; a continuación, **Analizar** utiliza ese intervalo como ventana.
- **Analizar** desplaza la ventana de análisis hacia la anotación cuando tú lo decidas; al desplazarte por la barra de navegación, el análisis nunca se vuelve a encuadrar.
- **Abrir el gráfico** permite seleccionar la herramienta de la que procede la anotación.
- La opción **Abrir en una ventana independiente** mantiene una nota larga junto a los gráficos mientras editas.
- **Siguiente** / **Anterior**: recorre las notas en orden cronológico.
- Si minimizas la barra lateral, la barra de herramientas lleva la cuenta; la opción **Eliminar** borra la nota de todas partes a la vez.

| Clave | ¿Es así? |
| --- | --- |
| `N` | Añadir una anotación en el indicador de reproducción |
| `Cmd/Ctrl+Shift+A` | Mostrar u ocultar la barra de anotaciones |
| `Cmd/Ctrl+Enter` | Analizar la anotación seleccionada |
| `E` | Editar la anotación seleccionada |
| `Cmd/Ctrl+Backspace` | Eliminar la anotación seleccionada |

## Con un agente

Las anotaciones son la parte de un proyecto que un agente debe considerar como **propia del usuario**, por lo que se escriben en forma de registros, no como un chat:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

En el puente, una nueva anotación captura una instantánea de la carta en tiempo real cuando esta está abierta. En modo «headless», `save_project` escribe las anotaciones que le pases, que es la forma en que un script deja un proyecto con sus resultados adjuntos.

`create_annotation`, `update_annotation`, `delete_annotation` y `set_selected_annotation` solo están disponibles en la aplicación; la lectura (`list_annotations`, `get_annotation`) y la escritura de proyectos completos funcionan en modo sin interfaz gráfica.

## Desde la línea de comandos

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` toma una matriz JSON de objetos de anotación —la misma estructura que imprime `--json`— y `--to` escribe una copia modificada en lugar de editar directamente en el archivo, lo cual es una práctica segura en un script. Los valores fijos de una anotación se conservan, por lo que una nota creada en la aplicación sigue siendo legible solo a partir del archivo.

Siguiente: [Comparar dos proyectos](007_compare.md)
