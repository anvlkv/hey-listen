---
slug: 008-preview
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 008 — Escuche y controle la reproducción mediante el teclado

**En resumen.** Escuchar es la forma de comprobar una interpretación. El control de reproducción reproduce la ventana de análisis, los gráficos siguen un indicador de reproducción compartido y el teclado enmarca una ventana sin salir de la grabación.

![El control de reproducción, debajo de la forma de onda](../assets/008-transport.png)

## Reproduzca la ventana

1. Pulse **Reproducir** (o `Space`) para reproducir en bucle la ventana de análisis. **Detener** mantiene el indicador de reproducción donde está; el botón «Volver al inicio» le lleva de vuelta al principio.
2. Seleccione el **dispositivo de salida** y la **ganancia** en la barra de herramientas, y observe el medidor de **nivel**.
3. Si desplaza la ventana de análisis mientras se reproduce, la vista previa se recarga en la nueva región, en lugar de reproducir audio que ya no puede ver.
4. Abra la ventana emergente de velocidad para cambiar la velocidad. Al ralentizarla, cambia lo que oye, pero nunca lo que se mide.

La escala es logarítmica, por lo que la velocidad a la mitad y el doble de la normal se perciben como igualmente alejadas de la normal. Mientras escucha, el indicador de reproducción se dibuja en todos los gráficos basados en el tiempo —forma de onda, espectrograma, pista de tono— de modo que cada momento que oye es un momento que puede leer.

## Avanzado: bucle, seguimiento y enlaces

- **Loop** (activado por defecto) reproduce la ventana en bucle; si se desactiva, la reproducción se detiene al final.
- **«Seguir el indicador de reproducción»** desplaza la línea de tiempo para mantener visible el indicador de reproducción activo.
- La lectura de la posición es `playhead / source duration`, independientemente de la ventana.
- Si la vista previa no se inicia, se indicará el motivo en la barra de herramientas; al volver a intentarlo, el mensaje desaparecerá una vez que la reproducción funcione.

| Clave | ¿ |
| --- | --- |
| `Space` / `Shift+Space` | Reproducir o pausar/detener |
| `L` | Repetir la ventana |
| `←` / `→` | Desplazamiento (1 % del intervalo visible); `Shift` para diez pasos |
| `Alt+←` / `Alt+→` | Desplazamiento por un fotograma de muestra |
| `Home` / `End` | Cabezal de reproducción al inicio / al final |
| `F` | Siga el indicador de reproducción |
| `?` | Atajos de teclado |

![La ventana «Atajos de teclado»: cada comando, su combinación predeterminada y la actual](../assets/008-shortcuts.png)

**Modifique sus atajos.** La ventana muestra todos los comandos por categoría con su combinación de teclas actual, además de las teclas fijas del menú nativo (Nuevo, Abrir, Guardar, Guardar como, Nueva ventana, Salir). Busque un comando y, a continuación, grabe una nueva combinación de teclas: `Escape` cancela, un `Backspace` sin más desasigna, y una combinación ya utilizada por otro comando en un ámbito que se solapa se rechaza en lugar de ser «robada» en silencio. **Restablecer todo** restablece los valores predeterminados. Una nueva asignación de teclas surte efecto de inmediato.

Escribir en un campo de búsqueda nunca activa un atajo.

## Con un agente

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` se establece por defecto en la ventana de análisis actual y la reproduce en bucle, de modo que un agente puede señalar el momento que está describiendo y permitirle escucharlo. La reproducción requiere la aplicación: en modo sin interfaz gráfica no hay ningún dispositivo de salida a través del cual reproducir el sonido.

## Desde la línea de comandos

La CLI no dispone de reproducción ni de dispositivo de salida —por diseño—: una ejecución por lotes no debe depender de un altavoz. Para comprobar un fragmento de forma auditiva, reprodúzcalo en la aplicación o en cualquier reproductor. Para comprobarlo por número, ejecute los analizadores sobre esa ventana (`--start`/`--end`, o una lista `--windows`). Véase [Medir el contenido de la ventana](005_analyzers.md).

Siguiente: [Conservar, deshacer y extraer los datos](009_projects.md)
