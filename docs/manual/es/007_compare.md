---
slug: 007-compare
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 007 — Comparar dos proyectos

**En resumen.** Hey Listen compara **proyectos**, no dos pistas en una misma ventana: se trata del mismo analizador aplicado a dos grabaciones, cada una con su propia ventana, filtro y opciones. La cuestión no es que las curvas difieran, sino si difieren por una razón en la que pueda confiar.

![Una comparación, con su diferencia y sus salvedades](../assets/007-compare.png)

## Configure una comparación

1. Abra la segunda grabación en su propia ventana de proyecto: **Archivo → Nueva ventana**; a continuación, abra o grabe su fuente.
2. En el primer proyecto, abra el analizador que le interese.
3. Haga clic con el botón derecho del ratón en su pestaña y seleccione **Comparar con…** (o utilice **Análisis → Comparar con…** con el analizador activo), y a continuación elija el otro proyecto.
4. Se abre una pestaña de comparación junto a ella. A es el proyecto con el que ha comenzado; B es la referencia.
5. Lea primero el encabezado. En él se nombran ambas partes —proyecto, ventana, canal— y la insignia indica si están **alineadas**.

## Lea la diferencia

**El gráfico.** Un gráfico de líneas representa A, B y Δ (B − A) juntos, con la escala propia del delta en la lectura situada encima (`Δ mean`, `max |Δ|`, correlación). Un mapa de calor o una vista matricial muestra un lado cada vez y ofrece un selector A / B / Δ, ya que dos imágenes en un mismo lienzo solo se ocultarían entre sí.

![Una comparación matricial, cambiada a Δ](../assets/007-matrix.png)

**La franja de aviso.** Por encima del gráfico, una línea discreta por cada hecho que la comparación debe admitir:

- *Delta sobre el intervalo común…* — las dos ventanas difieren en longitud, por lo que el delta solo abarca la parte que comparten.
- *Hay un parámetro que difiere —ábralo para verlo*—, por ejemplo, el canal, el tamaño de la FFT o la función de ventana. Una diferencia entre distintos ajustes no es una diferencia.
- *Referencia guardada*, *Referencia cerrada* y *El audio de referencia se almacena junto con la comparación…* describen en qué consiste realmente la cara B.

**Tiempo relativo.** Los lados se alinean al inicio de cada ventana de análisis, por lo que dos grabaciones de diferente duración siguen comparándose de forma equitativa. **Ajuste fino B** desplaza la referencia en ese eje relativo; **Restablecer** la devuelve a cero.

## Avanzado: cómo mantenerlo y cuándo una diferencia no es fiable

La comparación se mantiene en el proyecto de origen. Al cerrar la pestaña de comparación o la ventana de referencia, se conserva el último resultado: las actualizaciones en tiempo real se detienen y un banner lo indica. El menú desplegable de referencia vuelve a la misma pestaña en lugar de abrir otra, y **Abrir referencia** / **Mostrar referencia** pone en primer plano el otro proyecto. **Separar en ventana** asigna a la comparación su propia ventana.

Una comparación **guardada** almacena el audio de la ventana de referencia, por lo que se vuelve a abrir sin el proyecto de referencia y sigue generando un delta después de que modifique la FFT o las opciones de la herramienta; el audio de referencia se vuelve a analizar en la cuadrícula de este lado.

Confíe en un delta cuando la insignia indique **Alineado** y la barra de avisos no muestre ningún mensaje. Considérelo un indicador cuando las cuadrículas difieran, los filtros difieran o las ventanas apenas se superpongan: esos son los casos en los que una diferencia puede deberse a la configuración y no al sonido.

## Con un agente

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

La respuesta incluye los resúmenes de ambas partes, los datos comparativos, la alineación relativa y la diferencia por familia. `bOffset` desplaza la referencia en el eje relativo, exactamente igual que lo hace **Ajustar con precisión B**. B es de solo lectura: una comparación nunca modifica el audio, la ventana, los parámetros ni las pestañas del proyecto de referencia.

Lea `mismatches` y `alignment.common` antes de señalar una diferencia. La última comparación satisfactoria se almacena en el proyecto propietario, por lo que `save_project` la guarda y la aplicación la vuelve a abrir como una pestaña de comparación. `open_project_window` abre una referencia en una segunda ventana cuando desee ver una comparación en tiempo real.

## Desde la línea de comandos

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` recorta ambos lados hasta su punto de intersección en el tiempo absoluto, en lugar de realizar la comparación en el eje relativo. `--save` guarda el proyecto de origen con las instantáneas de referencia añadidas; así es como un lote deja un registro de la comparación que la aplicación puede volver a abrir.

Siguiente: [Escuche y controle con el teclado](008_preview.md)
