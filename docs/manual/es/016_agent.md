---
slug: 016-agent
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 016 — Trabaje con el agente integrado

**En resumen.** El agente integrado es un colaborador dentro de la ventana: seleccione **Agente** en el botón **IA** de la barra de herramientas, configure un proveedor y un modelo, y chatee mientras el agente abre herramientas, realiza análisis, crea gráficos de análisis y exporta —dentro de la carpeta que usted elija y nada fuera de ella—.

![La barra de chat: una solicitud del usuario, una fila compacta de herramientas y la respuesta del agente](../assets/016-chat.png)

## Inicie un chat

1. Abra **IA** en la barra de herramientas y seleccione **Agente** en el selector (**Desactivado** · **MCP** · **Agente**). La ventana emergente muestra ahora la configuración del agente.
2. Seleccione un **Proveedor**, elija un **Modelo** (o introduzca un identificador de modelo si el proveedor no lo tiene en su lista) y **Guarde** una clave API. La clave se envía a Stronghold y no vuelve a mostrarse nunca más; la línea de estado indica si se ha guardado una.
3. Elija una carpeta de **Área de trabajo**. Se trata del entorno de pruebas del agente: todos los archivos que lea o escriba deben resolverse dentro de ella y, hasta que se elija una, las herramientas de archivos no funcionarán.
4. Abra **Chat** en la barra de actividades. Escriba una solicitud y pulse `Enter` (`Shift+Enter` para un salto de línea). El agente transmite su razonamiento, ejecuta herramientas en forma de filas compactas y responde en el historial de la conversación.
5. Compruebe el resultado: una fila de herramientas se despliega con sus argumentos y resultados, el resultado de un análisis se representa mediante el mismo gráfico que utiliza la aplicación, y el encabezado muestra el contexto que aún queda. Utilice la flecha de retroceso situada delante del título del chat para acceder al **Historial**, donde cada conversación anterior lleva el nombre de su proyecto.

![La ventana emergente de IA en modo «Agente»: proveedor, modelo, clave, espacio de trabajo y modo colaborativo](../assets/016-settings.png)

![Historial: conversaciones anteriores, cada una con el nombre de su proyecto](../assets/016-history.png)

## Avanzado: opciones y teclas

| Control | ¿ |
| --- | --- |
| **Modelo** (compositor) | Cambie el modelo para el siguiente turno sin salir del chat. |
| **Thinking** (editor) | Establezca el nivel de razonamiento que admite el modelo: **Desactivado**, **Bajo**, **Medio**, **Alto** o los niveles adicionales que ofrezca el modelo. |
| **Detener** | Finaliza la ejecución y cualquier herramienta que aún esté procesando datos. Los mensajes en cola se envían una vez finalizada la ejecución. |
| **Enviar mientras se ejecuta** | Su mensaje se añade al final de la cola; se enviará cuando finalice la ejecución actual. Mientras tanto, puede seguir escribiendo. |
| **Contexto** | Saldo restante de tokens para la conversación, mostrado en recuentos compactos (`1.5k`, `1.5m`). |
| **Espacio de trabajo** | La única carpeta a la que el agente puede acceder. Modifíquela en la ventana emergente de IA. |
| **Cooperativo (MCP)** | Expone un punto final MCP de una sola herramienta (`delegate_task`) junto al servidor principal; véase más abajo. |
| **Siga esta ventana** | Se ejecuta de forma silenciosa: las herramientas modifican el proyecto sin cambiar la vista. |

El agente utiliza la misma interfaz de herramientas que el servidor MCP, incluidos el **gráfico de análisis** y los nodos **Rhai**: puede crear un gráfico, ejecutarlo y leer cada resultado. Los resultados de sus herramientas se simplifican de forma predeterminada mediante el modo «punto de interés», de modo que los picos, los valles, las transiciones y los fotogramas más ricos y más monótonos se conservan en un resultado extenso.

## Con un agente

Un cliente externo puede asignar una tarea a este agente integrado a través del **modo cooperativo**. Active el **modo cooperativo** en la configuración del agente; la ventana emergente muestra el punto de conexión (puerto predeterminado `47101`) y una configuración de cliente que se puede copiar. El punto de conexión da servicio exactamente a una herramienta:

```text
delegate_task { task: "Find the loop and compare it with reference.heyl",
                project: "song", workingDirectory: "/abs/projects" }
```

- `project` es una etiqueta de ventana o un nombre de visualización (por defecto: el proyecto activo).
- `workingDirectory` es la raíz del entorno de pruebas para esa ejecución (por defecto: el espacio de trabajo configurado); anula el espacio de trabajo únicamente para esta llamada.
- La llamada crea una nueva sesión, ejecuta el mismo bucle y espera el resultado. Quien realiza la llamada obtiene un resultado conciso —`sessionId`, `status`, un `output` final con longitud limitada, `usage`, y el proyecto y el directorio resueltos—, no la transcripción completa.
- La ejecución sigue siendo visible en la aplicación: se transmite en **Chat** y se almacena en **Historial** en una nueva sesión, y **Detener** la cancela como cualquier otra ejecución.

Conecte un cliente MCP externo a través del puente:

```sh
heylisten-mcp --coop
```

La superficie completa de MCP que controla el agente es la referencia del agente: [Control del motor de análisis](audio-analysis/SKILL.md), [Servidor MCP](audio-analysis/mcp.md) y [Gráficos de análisis](audio-analysis/analysis-graphs.md).

## Desde la línea de comandos

El agente integrado reside en la aplicación, por lo que su bucle no tiene entrada en la CLI; un script le delega tareas a través del punto final cooperativo (`heylisten-mcp --coop`) o utiliza directamente el motor por lotes:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
```

## Dónde encaja

El conmutador y los rieles forman parte de [la ventana](001_shell.md); lo que el agente mide son [los analizadores](005_analyzers.md) y [los gráficos de análisis](014_analysis-graphs.md). Para ver un caso práctico que se puede ejecutar de principio a fin, consulte [Análisis avanzado](015_advanced_analysis.md).

Volver al [índice del manual](README.md)
