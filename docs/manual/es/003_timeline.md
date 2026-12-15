---
slug: 003-timeline
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 003 — Plantea la pregunta en la línea de tiempo

**En resumen.** La línea de tiempo contiene la grabación completa. La **ventana de análisis** es la parte de la misma que mide cada analizador, por lo que es aquí donde una pregunta vaga («¿dónde cambia?») se convierte en una pregunta concreta («¿qué ocurre entre los 52,0 y los 83,2 segundos?»).

![La línea temporal con su ventana y su riel de canales](../assets/003-timeline.png)

## Configurar la ventana de análisis

1. Arrastra el cursor por la forma de onda para seleccionar una nueva ventana de análisis, del mismo modo que se selecciona texto.
2. Arrastra cualquiera de los bordes para ajustarlo.
3. O bien, introduce cifras exactas: el botón con el lápiz situado junto al indicador abre las opciones *Inicio*, *Fin* y *Duración*. Las flechas situadas junto a él permiten avanzar y retroceder por las ventanas recientes.
4. Vuelve a ejecutar lo que tengas abierto: al mover la ventana, se vuelven a ejecutar todos los analizadores abiertos en la nueva región. Los gráficos se ajustan a ella en lugar de mostrar una vista desactualizada.
5. **Acercar a la ventana** enmarca la selección; **Ajustar a toda la fuente** muestra todo.

![Los campos numéricos de una ventana que ya conoces](../assets/003-window.png)

Esas dos últimas son herramientas diferentes: una cambia lo que *ves*, y la otra cambia lo que *mides*. La lectura que aparece encima de la forma de onda siempre indica tanto la ventana como la duración de la fuente, por lo que nunca se confunden ambas.

## Fíjate en los carriles

En el audio multicanal, cada canal tiene su propia pista, con una barra que permite seleccionar la pista que se desea escuchar y analizar, además de una mezcla mono. La pista seleccionada destaca sobre las demás.

Un gráfico de filtro puede generar varios canales de salida (un nodo `Output` por cada uno). Mientras se aplica el filtro, las pistas de origen permanecen como fondo y cada salida se dibuja sobre ellas en el color filtrado, una fila de pista por salida — `Output 1`, `Output 2`, … en la barra. Cada rama es visible, analizable y reproducible en paralelo. El canal *de origen* que lee el gráfico es asunto del propio gráfico, y viene determinado por los `Ch` (`-1` mezclas descendentes) del nodo `Input`.

## Avanzado: el menú, el ajuste y el zoom

Haz clic con el botón derecho del ratón en la forma de onda para acceder a las acciones rápidas: *Establecer el inicio de la ventana aquí*, *Establecer el final de la ventana aquí*, *Añadir una anotación aquí*, *Ventana: fuente completa*, *Acercar a la ventana*, *Ajustar todo* y *Ajustar a la cuadrícula y a los marcadores*.

![Menú contextual de la línea de tiempo](../assets/003-menu.png)

La función **Ajustar** está desactivada por defecto. Actívala cuando quieras que un controlador se coloque sobre la cuadrícula de la regla o sobre un marcador, en lugar de debajo del puntero; desactívala cuando quieras que el fotograma se sitúe exactamente donde lo has arrastrado.

**Acercar y desplazarse.** Desplázate sobre la forma de onda para acercar la imagen y utiliza la barra situada en la parte inferior para desplazarte horizontalmente mientras estás acercado. El zoom y la ventana de análisis son independientes: el zoom nunca vuelve a ejecutar una herramienta.

| Clave | ¿Es así? |
| --- | --- |
| `←` / `→` | Mueve el indicador de reproducción (1 % del intervalo visible); `Shift` para diez pasos |
| `Alt+←` / `Alt+→` | Desplaza el indicador de reproducción un fotograma de muestra |
| `Home` / `End` | Posición del cursor al inicio/final del archivo original |
| `[` / `]` | Establecer el inicio y el final del fragmento en el indicador de reproducción |
| `PageUp` / `PageDown` | Ventana de análisis anterior / siguiente |
| `Z` | Amplía la vista a la ventana de análisis |
| `0` | Ajustar todo el código fuente |
| `=` / `-` | Acercar / Alejar |

La línea de tiempo indica qué acción ha realizado al pulsar una tecla —la hora y la ventana—, para que puedas seleccionar una ventana sin tener que fijarte en los números. Las teclas de reproducción y bucle se encuentran en [Escuchar y controlar con el teclado](008_preview.md).

## Con un agente

La ventana es un argumento en cada llamada, por lo que el agente formula la pregunta de forma explícita:

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` también admite `start`/`end` para una llamada. Por defecto, estos valores se guardan en el proyecto (por lo que la ventana en pantalla se actualiza); pasa `transient: true` para medir una región sin modificar la ventana del proyecto. `get_state.window` muestra el valor actual.

## Desde la línea de comandos

Las ventanas son la unidad de trabajo de la CLI. Una ventana o una lista de ellas:

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Un archivo de ventana contiene un `start,end[,tool,tool…]` por línea, con comentarios `#`, por lo que un lote puede medir todos los intervalos candidatos en una sola ejecución. `compare` sigue la misma idea para cada lado (`--a-start`, `--b-start`, …) más `--overlap`, que recorta ambos lados hasta su intersección en tiempo absoluto.

Siguiente: [Dar forma al sonido](004_graphs.md)
