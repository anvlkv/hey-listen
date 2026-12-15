---
slug: 008-preview
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 008 — Escucha y conduce con el teclado

**En resumen.** Escuchar es la forma de comprobar una interpretación. El reproductor reproduce la ventana de análisis, las partituras siguen un indicador de reproducción compartido y el teclado enmarca una ventana sin salir de la grabación.

![El transporte, bajo la forma de onda](../assets/008-transport.png)

## Juega en la ventana

1. Pulsa **Reproducir** (o `Space`) para reproducir en bucle la ventana de análisis. **Detener** mantiene el indicador de reproducción en su posición actual; el botón «Volver al inicio» te lleva al principio.
2. Selecciona el **dispositivo de salida** y la **ganancia** en la barra de herramientas y observa el indicador de **nivel**.
3. Si mueves la ventana de análisis mientras se reproduce, la vista previa se recargará en la nueva región, en lugar de seguir reproduciendo el audio que ya no ves.
4. Abre el menú emergente de velocidad para cambiar la velocidad. Al reducir la velocidad, cambia lo que oyes, pero nunca lo que se mide.

La escala es logarítmica, por lo que la mitad y el doble de la velocidad parecen estar a la misma distancia de la velocidad normal. Mientras escuchas, el indicador de reproducción se dibuja en todos los gráficos basados en el tiempo —forma de onda, espectrograma, trazado de tono—; así, cada momento que oyes es un momento que puedes interpretar.

## Nivel avanzado: bucles, «follow» y enlaces

- **Bucle** (activado por defecto) reproduce la ventana de forma continua; si se desactiva, la reproducción se detiene al final.
- **«Seguir el indicador de reproducción»** desplaza la línea de tiempo para mantener visible el indicador de reproducción.
- El valor de posición es `playhead / source duration`, independientemente de la ventana.
- Si una vista previa no se inicia, se indica el motivo en la barra de herramientas; al volver a intentarlo, el mensaje desaparece una vez que la reproducción funciona.

| Clave | ¿Es así? |
| --- | --- |
| `Space` / `Shift+Space` | Reproducir o pausar / detener |
| `L` | Recorrer la ventana |
| `←` / `→` | Buscar (1 % del campo de visión); `Shift` durante diez pasos |
| `Alt+←` / `Alt+→` | Buscar por un marco de muestra |
| `Home` / `End` | Situar el cursor de reproducción al principio / al final |
| `F` | Sigue el indicador de reproducción |
| `?` | Atajos de teclado |

![Ventana «Atajos de teclado»: cada comando, su combinación predeterminada y la actual](../assets/008-shortcuts.png)

**Cambia tus atajos.** La ventana muestra todos los comandos por categoría junto con su combinación de teclas actual, además de las teclas fijas del menú nativo (Nuevo, Abrir, Guardar, Guardar como, Nueva ventana, Salir). Busca un comando y, a continuación, graba una nueva combinación: `Escape` cancela, un simple `Backspace` elimina la combinación, y una combinación ya utilizada por otro comando en un ámbito que se solapa se rechaza en lugar de ser «robada» en silencio. **Restablecer todo** restaura los valores predeterminados. Una nueva combinación surte efecto inmediatamente.

Al escribir en un campo de búsqueda nunca se activa un atajo.

## Con un agente

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` se establece por defecto en la ventana de análisis actual y la reproduce en bucle, de modo que un agente puede señalar el momento que está describiendo y permitirte escucharlo. La reproducción requiere la aplicación: en modo «headless» no hay ningún dispositivo de salida a través del cual reproducir el sonido.

## Desde la línea de comandos

La CLI no dispone de reproducción ni de dispositivo de salida —por diseño: una ejecución por lotes no debe depender de un altavoz. Para comprobar un intervalo de forma auditiva, reprodúcelo en la aplicación o en cualquier reproductor. Para comprobarlo numéricamente, ejecuta los analizadores sobre esa ventana (`--start`/`--end`, o una lista `--windows`). Consulta [Medir el contenido de la ventana](005_analyzers.md).

Siguiente: [Conservar, deshacer y eliminar los datos](009_projects.md)
