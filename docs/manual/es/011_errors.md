---
slug: 011-errors
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 011 — Cuando algo sale mal

**En resumen.** Hey Listen informa de un error en el lugar donde se ha producido y mantiene el resto de la ventana operativa. Nada se carga a medias: un archivo que no se abre deja una línea de tiempo vacía y un mensaje, no un silencio que parezca una grabación sin sonido.

![Un archivo que no se ha podido descodificar](../assets/011-error.png)

## Lea el mensaje allí donde aparezca

1. Lea el mensaje en el lugar donde apareció: la barra de herramientas, el panel «Fuentes», la pestaña del analizador o el editor de gráficos.
2. Solucione la causa y vuelva a intentarlo. La mayoría de los errores se resuelven con la siguiente acción que se realice correctamente.
3. Si una edición ha salido mal, deshaga la acción. Si toda una sesión ha salido mal, vuelva a abrir el `.heyl` guardado: un archivo es un punto de partida repetible.

La regla es un mensaje por superficie: una fuente con error no atenúa también un analizador, y una ejecución fallida del analizador no cierra su pestaña. De ese modo, el mensaje que ve identifica lo que hay que corregir.

## Avanzado: cada mensaje y su significado

| Lo que ve | Qué significa esto |
| --- | --- |
| Un error en la barra de herramientas, línea de tiempo vacía, `Source failed — see Sources` | No se ha podido analizar ni descodificar el archivo. No se ha conservado nada del mismo. |
| Un error en una pestaña del analizador | Esa ejecución ha fallado. La pestaña permanece abierta; ajuste la ventana o las opciones y vuelva a ejecutarla. |
| Un error en el gráfico; se mantiene el gráfico anterior | El gráfico ha sido rechazado. Su estado (aplicado/omitido) permanece sin cambios hasta que lo corrija. |
| Advertencia sobre el gráfico: *La salida no está conectada* | El gráfico no genera ninguna salida, por lo que no hay nada que escuchar ni medir. |
| Un renderizado fallido | El editor de gráficos o el panel «Fuentes» lo indican; la opción **Renderizar** vuelve a estar disponible. |
| Un banner sobre el dispositivo de salida | El dispositivo ha desaparecido o está ocupado. El mensaje desaparece cuando el dispositivo vuelve a estar disponible. |
| Una vista previa que no se inicia | La barra de herramientas lo indica; al volver a intentarlo, el mensaje desaparece una vez que la reproducción funciona. |
| Un proyecto que no se abre | La barra de herramientas lo indica. Un *enlace perdido* es diferente: el proyecto se abre sin el audio. |
| Una fila de herramientas marcada como fallida en el chat | La llamada del agente ha fallado; la fila muestra el error y la ejecución puede continuar o detenerse con **Detener**. |

El registro de la aplicación recoge los mismos fallos con marcas de tiempo. *Ayuda → Mostrar registro…* lo abre; *Abrir carpeta de registro* muestra el archivo. Allí también aparece un análisis lento, con repeticiones mientras sigue ejecutándose, lo que permite distinguir entre «sigue funcionando» y «se ha bloqueado».

## Con un agente

Una llamada fallida se devuelve como un error, no como un resultado vacío, por lo que un agente debe informar del fallo en lugar de especular sobre los ceros:

- Una ruta incorrecta o un archivo indecodificable da error `open_audio_file`.
- Una herramienta o clave de opción desconocida provoca el fallo de la llamada en lugar de ser ignorada (las claves de opción se validan con respecto al catálogo).
- `compare_analysis` devuelve los datos comparativos incluso cuando la diferencia es mínima; lea `mismatches` y `alignment.common` antes de afirmar que existe una diferencia.

En modo «headless» no hay barra de herramientas: el error es la respuesta. En el «bridge», la ventana también lo muestra, de modo que puede ver lo que ve el agente. En la barra de chat del agente integrado, una llamada fallida aparece en su fila de herramientas, y **Detener** pone fin a la ejecución y a cualquier cálculo que aún esté en curso; los mensajes en cola se envían una vez que finaliza la ejecución cancelada.

## Desde la línea de comandos

La CLI escribe una línea JSON por cada resultado, y los archivos o herramientas que fallan se indican en esa línea en lugar de interrumpir el lote:

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Códigos de salida:

- `0` — todos los archivos y herramientas se han ejecutado correctamente.
- `1` — al menos uno ha fallado, o no se ha podido escribir la salida.
- `2`: un error de uso (un argumento incorrecto, una opción desconocida, un `--filter` inutilizable).

Sin `--fail-fast`, un archivo defectuoso no oculta los buenos resultados que se encuentran a su lado.

Siguiente: [Realice un análisis de principio a fin](012_tutorial.md)
