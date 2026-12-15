---
slug: 007-compare
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 007 — Comparar dos proyectos

**En resumen.** Hey Listen compara **proyectos**, no dos pistas en una misma ventana: se trata del mismo analizador aplicado a dos grabaciones, cada una con su propia ventana, filtro y opciones. La cuestión no es que las curvas difieran, sino si difieren por una razón en la que puedas confiar.

![Una comparación, con su delta y sus matizaciones](../assets/007-compare.png)

## Configurar una comparación

1. Abre la segunda grabación en su propia ventana de proyecto: **Archivo → Nueva ventana**; a continuación, abre o graba su fuente.
2. En el primer proyecto, abre el analizador que te interese.
3. Haz clic con el botón derecho del ratón en su pestaña y selecciona **Comparar con…** (o utiliza **Análisis → Comparar con…** con el analizador activo) y, a continuación, selecciona el otro proyecto.
4. Se abre una pestaña de comparación junto a ella. A es el proyecto con el que has empezado; B es la referencia.
5. Lee primero el encabezado. En él se nombran ambas partes —proyecto, ventana, canal— y la insignia indica si están **alineadas**.

## Lee la diferencia

**El gráfico.** Un gráfico de líneas representa A, B y Δ (B − A) juntos, con la escala propia del delta indicada en la leyenda situada encima (`Δ mean`, `max |Δ|`, correlación). Un mapa de calor o una vista matricial muestra un lado cada vez y ofrece un selector A / B / Δ, ya que dos imágenes en un mismo lienzo solo se ocultarían entre sí.

![Comparación de matrices, con cambio a Δ](../assets/007-matrix.png)

**La franja informativa.** Encima del gráfico, una línea discreta por cada dato que la comparación debe reconocer:

- *Delta sobre el tramo común…* — las dos ventanas tienen longitudes diferentes, por lo que el delta solo abarca la parte que comparten.
- *Hay un parámetro que difiere —abre para verlo*—, por ejemplo, el canal, el tamaño de la FFT o la función de ventana. Una diferencia entre distintos ajustes no es una diferencia.
- *Referencia guardada*, *Referencia cerrada* y *El audio de referencia se almacena junto con la comparación…* describen en qué consiste realmente la cara B.

**Tiempo relativo.** Las líneas de las partes se alinean al inicio de cada ventana de análisis, por lo que dos grabaciones de diferente duración se pueden comparar de forma equitativa. **Ajuste fino B** desplaza la referencia en ese eje relativo; **Restablecer** la devuelve a cero.

## Nivel avanzado: cómo conservarlo y cuándo un delta no es fiable

La comparación se mantiene activa en el proyecto de origen. Al cerrar la pestaña de comparación o la ventana de referencia, se conserva el último resultado: las actualizaciones en tiempo real se detienen y aparece un mensaje que lo indica. El menú desplegable de referencia vuelve a la misma pestaña en lugar de abrir otra, y las opciones **Abrir referencia** / **Mostrar referencia** traen al primer plano el otro proyecto. ****Separar en ventana**** abre la comparación en una ventana independiente.

Una comparación **guardada** almacena el audio de la ventana de referencia, por lo que se vuelve a abrir sin el proyecto de referencia y sigue generando un delta después de modificar la FFT o las opciones de la herramienta; el audio de referencia se vuelve a analizar en la cuadrícula de este lado.

Fíate de un Delta cuando la insignia indique **Alineado** y la barra de aviso no muestre ninguna indicación. Tómalo como un indicador cuando las cuadrículas difieran, los filtros difieran o las ventanas apenas se superpongan: esos son los casos en los que una diferencia puede deberse a la configuración y no al sonido.

## Con un agente

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

La respuesta incluye los resúmenes de ambas partes, los datos de comparabilidad, la alineación relativa y la diferencia por familia. `bOffset` desplaza la referencia en el eje relativo, exactamente igual que lo hace **Ajuste fino B**. B es de solo lectura: una comparación nunca modifica el audio, la ventana, los parámetros ni las pestañas del proyecto de referencia.

Lee `mismatches` y `alignment.common` antes de señalar una diferencia. La última comparación realizada con éxito se guarda en el proyecto propietario, por lo que `save_project` la escribe y la aplicación la vuelve a abrir como una pestaña de comparación. `open_project_window` abre una referencia en una segunda ventana cuando quieres ver una comparación en tiempo real.

## Desde la línea de comandos

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` recorta ambos lados hasta su punto de intersección en tiempo absoluto, en lugar de realizar la comparación en el eje relativo. `--save` guarda el proyecto de origen con las instantáneas de referencia añadidas; así es como un lote deja un registro de comparación que la aplicación puede volver a abrir.

Siguiente: [Escuchar y conducir con el teclado](008_preview.md)
