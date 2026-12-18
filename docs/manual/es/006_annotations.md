---
slug: 006-annotations
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 006 — Conserve lo que encuentre

**En resumen.** Una **anotación** es su nota, asociada a un momento o a un intervalo. Conserva lo que usted vio —los números y los ajustes— para que un cambio posterior en el análisis no pueda sobrescribir sus datos. Las notas detectadas en un resultado de tono o melodía son **segmentos de nota**, no anotaciones; esas son el resultado del analizador, no lo que usted ha escrito.

![Una anotación seleccionada, dibujada en la barra y en la línea de tiempo](../assets/006-annotations.png)

## Marque un momento

1. Añada uno: el **+** en el panel «Anotaciones», **Añadir una anotación aquí** al hacer clic con el botón derecho en la línea de tiempo, el **+** en la barra de herramientas de la línea de tiempo (en el indicador de reproducción) o el mismo comando al hacer clic con el botón derecho en un gráfico.
2. Escríbalo en Markdown. La **primera línea se convierte en el título**, de modo que la barra de navegación siga siendo fácil de leer.
3. Pulse **Guardar** (o `Cmd/Ctrl+Enter`). Al escribir una nota, la ventana ni el indicador de reproducción se desplazan; usted está registrando lo que ve, no modificándolo.
4. Haga clic en el título de una anotación para **seleccionarla**. Quedará resaltada en la barra lateral, en el carril de anotaciones de la línea de tiempo y en todos los gráficos basados en el tiempo, de modo que un momento concreto se pueda localizar en cualquier lugar.

![Edición de una anotación existente in situ](../assets/006-editor.png)

Cada ficha contiene a qué está vinculada la nota: la herramienta (o *Timeline*) y el momento o intervalo. Una anotación con un rango puede analizarse como una ventana con un solo clic.

## Avanzado: valores congelados, rangos y el rastro

- **Valores congelados.** Una anotación en un gráfico almacena la lectura y los ajustes que la generaron. Si cambia la FFT o vuelve a ejecutar el análisis más tarde, la ficha conserva su instantánea; cuando el valor en tiempo real difiere, se muestra tachado junto al valor congelado, de modo que la desviación sea visible en lugar de pasar desapercibida.
- **Intervalos.** Arrastre el cursor por la banda de anotaciones de la línea de tiempo, o por la banda de un gráfico, para marcar un intervalo. Sus extremos se pueden arrastrar; a continuación, **Analizar** utiliza ese intervalo como ventana.
- **Analizar** desplaza la ventana de análisis hacia la anotación cuando usted lo decida; navegar por la barra de navegación nunca reajusta el marco del análisis.
- **«Abrir el gráfico»** centra la herramienta de la que procede la anotación.
- La opción **Abrir en una ventana propia** mantiene una nota extensa junto a los gráficos mientras edita.
- **Siguiente** / **Anterior**: avance por las notas en orden cronológico.
- Si contrae la barra lateral, la barra de herramientas mantiene un recuento; **Eliminar** borra la nota de todas partes a la vez.

| Clave | ¿ |
| --- | --- |
| `N` | Añada una anotación en el indicador de reproducción |
| `Cmd/Ctrl+Shift+A` | Mostrar u ocultar el panel «Anotaciones» |
| `Cmd/Ctrl+Enter` | Analice la anotación seleccionada |
| `E` | Edite la anotación seleccionada |
| `Cmd/Ctrl+Backspace` | Elimine la anotación seleccionada |

## Con un agente

Las anotaciones son la parte de un proyecto que un agente debe tratar como **propiedad del usuario**, por lo que se escriben como registros, no como chat:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

En el puente, una nueva anotación captura una instantánea del gráfico en tiempo real cuando dicho gráfico está abierto. Sin interfaz gráfica, `save_project` escribe las anotaciones que usted le pase, que es la forma en que un script abandona un proyecto con sus hallazgos adjuntos.

`create_annotation`, `update_annotation`, `delete_annotation` y `set_selected_annotation` son exclusivos de la aplicación; la lectura (`list_annotations`, `get_annotation`) y la escritura de proyectos completos funcionan sin interfaz gráfica.

## Desde la línea de comandos

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` toma una matriz JSON de objetos de anotación —la misma estructura que imprime `--json`— y `--to` escribe una copia modificada en lugar de editar in situ, lo cual es una práctica segura en un script. Los valores congelados de una anotación se conservan con ella, por lo que una nota realizada en la aplicación sigue siendo legible a partir del propio archivo.

Siguiente: [Comparar dos proyectos](007_compare.md)
