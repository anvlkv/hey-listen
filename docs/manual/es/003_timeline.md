---
slug: 003-timeline
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 003 — Plantee la pregunta en la línea de tiempo

**En resumen.** La línea de tiempo contiene la grabación completa. La **ventana de análisis** es la parte de la misma que mide cada analizador, por lo que es aquí donde una pregunta vaga («¿dónde cambia?») se convierte en una pregunta específica («¿qué ocurre entre los 52,0 y los 83,2 segundos?»).

![La línea de tiempo con su ventana y su barra de canales](../assets/003-timeline.png)

## Configure la ventana de análisis

1. Arrastre el cursor por la forma de onda para seleccionar una nueva ventana de análisis, del mismo modo que seleccionaría texto.
2. Arrastre cualquiera de los bordes para ajustarlo.
3. O introduzca números exactos: el botón con forma de lápiz situado junto a la lectura abre los campos *Inicio*, *Fin* y *Duración*. Las flechas situadas junto a él permiten desplazarse hacia atrás y hacia adelante por las ventanas recientes.
4. Vuelva a ejecutar lo que tenga abierto: al desplazar la ventana, se vuelven a ejecutar todos los analizadores abiertos en la nueva región. Los gráficos se reajustan a ella en lugar de mostrar una vista obsoleta.
5. **«Ampliar a la ventana»** enmarca la selección; **«Ajustar todo el código fuente»** muestra todo el contenido.

![Los campos numéricos de la ventana, para una ventana que ya conoce](../assets/003-window.png)

Estas dos últimas son herramientas diferentes: una cambia lo que *ve*, la otra cambia lo que *mide*. La lectura situada encima de la forma de onda siempre indica tanto la ventana como la duración de la fuente, por lo que nunca se confunden ambas.

## Lea las pistas

En el audio multicanal, cada canal dispone de su propio carril, con una barra que permite seleccionar el carril que desea escuchar y analizar, además de una mezcla mono. El carril seleccionado destaca visualmente.

Un gráfico de filtro puede generar varios canales de salida (un nodo `Output` por cada uno). Mientras se aplica el filtro, las vías de origen permanecen como fondo y cada salida se traza sobre ellas en el color filtrado, una fila de vía por salida — `Output 1`, `Output 2`, … en el carril. Cada rama es visible, analizable y reproducible en paralelo. El canal *de origen* que lee el gráfico es asunto del propio gráfico, y viene determinado por los `Ch` (mezclas descendentes `-1`) de su nodo `Input`.

## Avanzado: el menú, el ajuste y el zoom

Haga clic con el botón derecho del ratón en la forma de onda para acceder a las acciones rápidas: *Establecer el inicio de la ventana aquí*, *Establecer el final de la ventana aquí*, *Añadir una anotación aquí*, *Ventana: fuente completa*, *Ampliar a la ventana*, *Ajustar todo* y *Ajustar a la cuadrícula y a los marcadores*.

![El menú contextual de la línea de tiempo](../assets/003-menu.png)

La **función de ajuste** está desactivada por defecto. Actívela cuando desee que un controlador se sitúe sobre la cuadrícula de la regla o sobre un marcador, en lugar de debajo del puntero; desactívela cuando desee seleccionar el fotograma exacto al que ha arrastrado el controlador.

**Acercar y desplazarse.** Desplácese sobre la forma de onda para acercar la imagen y utilice la barra situada en la parte inferior para desplazarse horizontalmente mientras está ampliada. El zoom y la ventana de análisis son independientes: el zoom nunca vuelve a ejecutar una herramienta.

| Clave | ¿ |
| --- | --- |
| `←` / `→` | Desplace el indicador de reproducción (1 % del intervalo visible); `Shift` durante diez pasos |
| `Alt+←` / `Alt+→` | Desplace el indicador de reproducción un fotograma de muestra |
| `Home` / `End` | Posición del cursor en el inicio/final del archivo original |
| `[` / `]` | Establezca el inicio y el final de la ventana en el indicador de reproducción |
| `PageUp` / `PageDown` | Ventana de análisis anterior / siguiente |
| `Z` | Amplíe la vista a la ventana de análisis |
| `0` | Adapte todo el texto original |
| `=` / `-` | Acercar / alejar |

La línea de tiempo indica qué ha hecho cada movimiento del teclado —la hora y la ventana— para que pueda delimitar una ventana sin tener que fijarse en los números. Las teclas de reproducción y bucle se encuentran en [Escuchar y controlar con el teclado](008_preview.md).

## Con un agente

La ventana es un argumento en cada llamada, por lo que un agente formula la pregunta de forma explícita:

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` también admite `start`/`end` para una sola llamada. Por defecto, estos valores se guardan en el proyecto (de modo que la ventana en pantalla se actualiza en consecuencia); introduzca `transient: true` para medir una región sin modificar la ventana del proyecto. `get_state.window` muestra el valor actual.

## Desde la línea de comandos

Las ventanas son la unidad de trabajo de la CLI. Un intervalo, o una lista de ellos:

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Un archivo de ventana contiene un `start,end[,tool,tool…]` por línea, con `#` comentarios, de modo que un lote puede medir todos los intervalos candidatos en una sola ejecución. `compare` aplica el mismo principio a cada lado (`--a-start`, `--b-start`, …) más `--overlap`, que recorta ambos lados hasta su intersección en tiempo absoluto.

Siguiente: [Dar forma al sonido](004_graphs.md)
