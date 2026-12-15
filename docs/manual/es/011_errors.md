---
slug: 011-errors
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 011 — Cuando algo sale mal

**En resumen.** Hey Listen informa del error justo donde se ha producido y permite seguir utilizando el resto de la ventana. No hay nada cargado a medias: un archivo que no se abre deja una línea de tiempo vacía y un mensaje, en lugar de un silencio que parezca una grabación sin sonido.

![Un archivo que no se ha podido descodificar](../assets/011-error.png)

## Lee el mensaje donde aparece

1. Lee el mensaje en el lugar donde apareció: la barra de herramientas, el panel «Fuentes», la pestaña del analizador o el editor de gráficos.
2. Soluciona el problema y vuelve a intentarlo. La mayoría de los errores se resuelven con la siguiente acción que se realice correctamente.
3. Si una modificación ha salido mal, deshazla. Si toda una sesión ha salido mal, vuelve a abrir el archivo guardado `.heyl`: un archivo es un punto de partida que se puede repetir.

La regla es un mensaje por interfaz: si una fuente falla, no se atenúa también el analizador, y si falla una ejecución del analizador, no se cierra su pestaña. De este modo, el mensaje que ves indica exactamente qué es lo que hay que solucionar.

## Nivel avanzado: cada mensaje, qué significa

| Lo que ves | Qué significa |
| --- | --- |
| Un error en la barra de herramientas, línea de tiempo vacía, `Source failed — see Sources` | No se ha podido analizar ni descodificar el archivo. No se ha conservado nada de él. |
| Un error en una pestaña del analizador | La ejecución ha fallado. La pestaña permanece abierta; ajusta la ventana o las opciones y vuelve a ejecutarla. |
| Error en el gráfico; se ha conservado el gráfico anterior | El gráfico ha sido rechazado. Su estado (aplicado o omitido) permanecerá sin cambios hasta que lo corrijas. |
| Advertencia sobre el gráfico: *La salida no está conectada* | El gráfico no genera ninguna señal de salida, por lo que no hay nada que se pueda oír ni medir. |
| Un renderizado fallido | El editor de gráficos o el panel «Fuentes» lo indica; la opción **Render** vuelve a estar disponible. |
| Un banner sobre el dispositivo de salida | El dispositivo ha desaparecido o está ocupado. El mensaje desaparece cuando vuelve a haber un dispositivo disponible. |
| Una vista previa que no se inicia | La barra de herramientas lo indica; al volver a intentarlo, el mensaje desaparece en cuanto la reproducción funciona. |
| Un proyecto que no se pondrá en marcha | La barra de herramientas lo indica. Un *enlace perdido* es algo distinto: el proyecto se abre sin el audio. |

El registro de la aplicación recoge los mismos errores con marcas de tiempo. Se abre mediante *Ayuda → Mostrar registro…*; la opción *Abrir carpeta de registros* muestra el archivo. Allí también aparece un análisis lento, con repeticiones mientras sigue en ejecución, lo que permite distinguir entre «sigue funcionando» y «se ha bloqueado».

## Con un agente

Una llamada fallida se devuelve como un error, no como un resultado vacío, por lo que un agente debería informar del fallo en lugar de sacar conclusiones a partir de los ceros:

- Una ruta incorrecta o un archivo que no se puede descodificar da como resultado `open_audio_file`.
- Si se detecta una herramienta u opción desconocida, la llamada se rechaza en lugar de ignorarse (las opciones se comprueban con el catálogo).
- `compare_analysis` devuelve los datos de comparabilidad incluso cuando el delta es limitado; lee `mismatches` y `alignment.common` antes de afirmar que existe una diferencia.

En el modo «Headless» no hay barra de herramientas: el error es la respuesta. En el puente, la ventana también lo muestra, por lo que puedes ver lo mismo que ve el agente.

## Desde la línea de comandos

La CLI escribe una línea JSON por cada resultado, y cualquier error en un archivo o una herramienta se indica en esa línea, en lugar de interrumpir el proceso por lotes:

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Códigos de salida:

- `0` — Todos los archivos y herramientas se han ejecutado correctamente.
- `1`: al menos uno ha fallado o no se ha podido escribir la salida.
- `2`: error de uso (un argumento incorrecto, una opción desconocida o un `--filter` inválido).

Sin `--fail-fast`, un archivo defectuoso no oculta los buenos resultados que lo rodean.

Siguiente: [Realizar un análisis de principio a fin](012_tutorial.md)
