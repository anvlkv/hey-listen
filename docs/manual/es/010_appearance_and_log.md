---
slug: 010-appearance-and-log
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 010 — Cambiar el aspecto, actualizar, leer el registro

**En resumen.** La apariencia es una configuración personal, no del proyecto: se guarda para la aplicación y define el estilo de los gráficos y los editores de gráficos, así como del shell. En esa misma esquina de los menús se instala la CLI y se abre el registro cuando necesitas ver qué estaba haciendo la aplicación.

![Ventana emergente «Apariencia»](../assets/010-appearance.png)

## Cambiar el aspecto

1. Abre **Apariencia** en la barra de herramientas.
2. Ajusta el **tamaño del texto** si te parece que todo se ve demasiado pequeño o demasiado grande.
3. Elige el **modo**: *Automático*, *Oscuro* o *Claro*. El modo *Automático* se adapta a la configuración de tu sistema.
4. Elige por separado un **tema oscuro** y un **tema claro**, para que cada modo conserve su propio aspecto.

Los temas se aplican al instante, tanto al Workbench como a los gráficos que se dibujan en él.

## Encuentra ayuda, novedades y el registro

- *Ayuda → Manual de Hey Listen* (`F1`) abre este manual en una ventana independiente. Se trata de la copia incluida con la aplicación, por lo que todos los capítulos funcionan sin conexión; los enlaces externos a la web se abren en tu navegador en lugar de sustituir la página actual.
- *Ayuda → Buscar actualizaciones…* comprueba si hay actualizaciones y muestra el resultado en el cuadro de diálogo «Acerca de».
- *Ayuda → Instalar herramienta de línea de comandos…* lee el estado real de la instalación y ofrece la acción correspondiente: **Instalar** si no está presente, **Actualizar** si está desactualizada, **Reparar** en cualquier otro caso, además de **Desinstalar**. La versión de la copia instalada coincide con la de la aplicación.
- *Ayuda → Mostrar registro…* abre una ventana con el registro de la aplicación; *Abrir carpeta de registros* muestra el archivo.

![La ventana de registro, con su filtro y el botón para activar o desactivar el seguimiento](../assets/010-log.png)

Cada análisis y comparación se registra al inicio y al final, indicando el tiempo transcurrido y el resultado, y esta información se actualiza mientras sigue ejecutándose; de este modo, una ejecución lenta se puede identificar y no pasa desapercibida.

El registro es un único archivo, con un límite de aproximadamente 2 MB: cuando alcanza ese tamaño, se reinicia en lugar de conservar archivos antiguos, por lo que nunca crece sin límite.

## Avanzado: temas como archivos

- **Importa** un archivo `.heyltheme` para añadir uno, **exporta** el tema actual para compartirlo, **elimina** un tema que ya no quieras o abre la carpeta de temas para editar un archivo manualmente.
- **Los gráficos también siguen el tema.** Los colores de un gráfico provienen del tema, por lo que una captura de pantalla realizada con un tema concreto se ajusta a la aplicación con ese mismo tema.
- Un tema es solo para Chrome: nunca modifica un proyecto, una medición ni un valor exportado.
- La preferencia de tema se guarda en la aplicación, no en el archivo `.heyl`.

## Con un agente

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

La preferencia de tema se aplica a nivel de aplicación y no se guarda en el proyecto, por lo que un agente que la configure modificará tu ventana, no el archivo. En modo sin interfaz gráfica, solo aparecen los temas incluidos en el paquete.

El registro de análisis es un archivo, no un recurso de MCP: léelo del disco si necesitas explicar por qué una ejecución ha sido lenta.

## Desde la línea de comandos

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

La CLI no tiene tema: muestra datos, no una ventana. Se vincula al mismo núcleo, por lo que un resultado calculado por un script y otro calculado en pantalla muestran los mismos números y el mismo formato.

Siguiente: [Cuando algo sale mal](011_errors.md)
