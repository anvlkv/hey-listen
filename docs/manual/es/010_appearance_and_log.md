---
slug: 010-appearance-and-log
locale: es
sourceCommit: 58098e1
status: machine-translated
---

# 010 — Cambie el aspecto, actualice y lea el registro

**En resumen.** La apariencia es una configuración personal, no de proyecto: se almacena para la aplicación y define el estilo de los gráficos y los editores de gráficos, así como del shell. En la misma esquina de los menús se instala la CLI y se abre el registro cuando necesite ver qué estaba haciendo la aplicación.

![La ventana emergente «Apariencia»](../assets/010-appearance.png)

## Cambie el aspecto

1. Abra **Apariencia** en la barra de herramientas.
2. Ajuste el **tamaño del texto** si todo le parece demasiado pequeño o demasiado grande.
3. Elija el **modo**: *Automático*, *Oscuro* o *Claro*. El modo *Automático* se adapta a la configuración de su sistema.
4. Elija un **tema oscuro** y un **tema claro** por separado, de modo que cada modo conserve su propio aspecto.

Los temas se aplican al instante, tanto al Workbench como a los gráficos que se dibujan en su interior.

## Encuentre ayuda, actualizaciones y el registro

- *Ayuda → Hey Listen Manual* (`F1`) abre este manual en una ventana independiente. Se trata de la copia incluida con la aplicación, por lo que todos los capítulos funcionan sin conexión; los enlaces externos a la web se abren en su navegador en lugar de sustituir la página actual.
- *Ayuda → Buscar actualizaciones…* comprueba y muestra el resultado en el cuadro de diálogo «Acerca de».
- *Ayuda → Instalar herramienta de línea de comandos…* lee el estado real de la instalación y ofrece la acción correspondiente: **Instalar** si no está presente, **Actualizar** si está desactualizada, **Reparar** en cualquier otro caso, además de **Desinstalar**. La versión de la copia instalada sigue la de la aplicación.
- *Ayuda → Mostrar registro…* abre una ventana con el registro de la aplicación; *Abrir carpeta de registros* muestra el archivo.

![La ventana de registro, con su filtro y el botón para seguir](../assets/010-log.png)

Cada análisis y comparación se registra al inicio y al final, con el tiempo transcurrido y el resultado, y se repite mientras sigue en ejecución; de este modo, una ejecución lenta resulta identificable en lugar de pasar desapercibida.

El registro es un único archivo, con un límite de aproximadamente 2 MB: cuando alcanza ese tamaño, se reinicia en lugar de conservar archivos por fechas, por lo que nunca crece sin límite.

## Avanzado: los temas como archivos

- **Importe** un archivo `.heyltheme` para añadir un tema, **exporte** el tema actual para compartirlo, **elimine** un tema que ya no desee o acceda a la carpeta de temas para editar un archivo manualmente.
- **Los gráficos también tienen tema.** Los colores de un gráfico provienen del tema, por lo que una captura de pantalla tomada con un tema concreto coincidirá con la aplicación en ese mismo tema.
- Un tema afecta únicamente a la interfaz gráfica: nunca modifica un proyecto, una medición ni un valor exportado.
- La preferencia de tema se almacena para la aplicación, no en el archivo `.heyl`.

## Con un agente

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

La preferencia de tema es a nivel de aplicación y no se guarda en un proyecto, por lo que un agente que la configure modificará su ventana, no el archivo. En modo sin interfaz gráfica, solo se muestran los temas incluidos en el paquete.

El registro de análisis es un archivo, no un recurso de MCP: léalo desde el disco si necesita explicar una ejecución lenta.

## Desde la línea de comandos

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

La CLI no tiene tema: muestra datos, no una ventana. Se vincula al mismo núcleo, por lo que un resultado calculado por un script y otro calculado en pantalla presentan los mismos números y el mismo formato.

Siguiente: [Cuando algo sale mal](011_errors.md)
