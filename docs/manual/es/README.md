---
slug: readme
locale: es
sourceCommit: ce35021
status: machine-translated
---

# Hey Listen — manual de usuario

«Hey Listen» mide un sonido y guarda lo que aprendes junto a él. Este manual acompaña a la aplicación que puedes abrir hoy mismo, con una tarea por capítulo.

## Empieza por la pregunta

| ¿Quieres…? | Leer |
| --- | --- |
| Instala Hey Listen o compílalo desde el código fuente | [000](000_install.md) |
| Echa un vistazo a un análisis completo, de principio a fin | [012](012_tutorial.md) |
| Averiguar en qué momento ocurre algo en una grabación | [001](001_shell.md), luego [003](003_timeline.md) |
| Descubre cómo suena un momento a través de los números | [005](005_analyzers.md) |
| Limpiar o aislar parte de la señal | [004](004_graphs.md) |
| Conserva la decisión que tomaste, junto con las pruebas que la respaldan | [006](006_annotations.md) |
| Comparar una grabación con otra | [007](007_compare.md) |
| Controla la ventana y trabaja sin el ratón | [008](008_preview.md) |
| Guarda el proyecto o transfiere los datos a otro lugar | [009](009_projects.md) |
| Importa audio o créalo | [002](002_sources.md) |
| Deja que un agente se encargue de la primera revisión | la capa *Con un agente* en cualquier capítulo, entonces [la referencia al agente](audio-analysis/SKILL.md) |
| Informar de un error, proponer una función o enviar un parche | [013](013_contributing.md) |

## Cómo se estructura cada capítulo

Lee la parte superior una vez; después, ve directamente a la capa que necesites. La sección central recibe su nombre por la tarea que realiza, no por una fase concreta.

| Capa | Qué te ofrece |
| --- | --- |
| **En resumen** | La pregunta a la que responde este capítulo, en unas pocas frases. |
| **La tarea** (nombre del capítulo) | Los pasos necesarios para llevar a cabo la tarea, en el orden en que hay que realizarlos. |
| **Avanzado: opciones y teclas** | Todos los controles de esa zona y solo los atajos que pertenecen a ella. |
| **Con un agente** | Las herramientas del Protocolo de Contexto de Modelos (MCP) que realizan la misma función. |
| **Desde la línea de comandos** | El comando `hey-listen-cli` para un lote, un script o la integración continua (CI). |

El agente es un colaborador externo opcional, no un elemento integrado en la aplicación que conozca la respuesta. El uso manual de la ventana y de la CLI es suficiente por sí solo. Cuando interviene un modelo —los analizadores psicoacústicos—, el manual lo indica y explica de qué depende el valor.

## Capítulos

| Capítulo | Respuestas |
| --- | --- |
| [000 — Instalar y compilar desde el código fuente](000_install.md) | Dónde conseguir la aplicación y cómo crearla tú mismo |
| [001 — Familiarízate con la ventana](001_shell.md) | Qué contiene cada región y cómo se comportan las pestañas |
| [002 — Abrir, grabar o sintetizar una fuente](002_sources.md) | De dónde procede el audio y dónde se almacena |
| [003 — Plantea la pregunta en la línea de tiempo](003_timeline.md) | Qué es la ventana de análisis; zoom, canales, ajuste |
| [004 — Dar forma al sonido](004_graphs.md) | Filtro, sintetizador, subsistemas e intercambio DOT |
| [005 — Mide el contenido de la ventana](005_analyzers.md) | ¿Qué herramienta responde a cada pregunta y cómo interpretarla? |
| [006 — Quédate con lo que encuentres](006_annotations.md) | Anotaciones: la nota, los valores fijos, el rastro |
| [007 — Comparar dos proyectos](007_compare.md) | A/B y Δ, alineación y cuándo un delta no es fiable |
| [008 — Escuchar y conducir con el teclado](008_preview.md) | Desplazamiento, velocidad, atajos y reconfiguración de teclas |
| [009 — Conservar, deshacer y extraer los datos](009_projects.md) | El archivo `.heyl`, deshacer, exportación a JSON/CSV/PNG/audio |
| [010 — Cambiar el aspecto, actualizar, leer el registro](010_appearance_and_log.md) | Temas, actualizaciones, instalación mediante la CLI, registro de la aplicación |
| [011 — Cuando algo sale mal](011_errors.md) | Cuándo se produce un fallo y cómo recuperarse |
| [012 — Realizar un análisis de principio a fin](012_tutorial.md) | Los capítulos, por orden: una grabación, una pregunta, una pasada |
| [013 — Aporta ideas, problemas y código](013_contributing.md) | Incidencias, solicitudes de incorporación de cambios y cómo trabajar con un agente |

El 012 es un resumen final, no una nueva sección: recorre un único proceso de análisis, desde «¿qué es este sonido?» hasta «aquí está el archivo», y remite al capítulo correspondiente a cada paso.

## Un proyecto para seguir de cerca

Los capítulos que explican el funcionamiento de la ventana también están disponibles en forma de guía en vídeo narrada: cada uno se reproduce junto con la aplicación en ejecución, con subtítulos, atajos de teclado y el cursor real. Se graba desde la propia aplicación, por lo que no puede desviarse del contenido escrito. También hay un vídeo más extenso, [Realizar un análisis de principio a fin](012_tutorial.md), que repasa los capítulos en orden; además, está transcrito, por lo que puedes seguirlo sin sonido.

Los ejemplos proceden de una grabación: un preludio de Grieg con un bucle de 31 segundos que sirve de ventana de análisis, y las anotaciones que explican por qué se eligió ese bucle. Cuando abres ese proyecto y sigues un capítulo, los números de una imagen coinciden con los de la siguiente. El capítulo de comparación añade un segundo proyecto, más breve, para que haya algo con lo que comparar.

## El mismo trabajo, para un agente

Un agente controla el mismo motor a través del Protocolo de Contexto de Modelo (MCP) o de la CLI por lotes. La referencia para esa interfaz se encuentra en este manual, por lo que ambas nunca presentan discrepancias:

| Página | Portadas |
| --- | --- |
| [Funcionamiento del motor de análisis](audio-analysis/SKILL.md) | Qué superficie utilizar y el flujo de trabajo que ambas comparten |
| [Servidor MCP](audio-analysis/mcp.md) | Herramientas, pestañas, ventanas, proyectos, anotaciones, exportación |
| [CLI por lotes](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analizadores](audio-analysis/analyzers.md) | Para qué sirve cada herramienta y en qué casos no es la más adecuada |
| [Gráficos de filtros y sintetizadores](audio-analysis/graphs.md) | Catálogo de nodos, DOT, subsistemas, diseño de sonido |

Cada uno de los capítulos que aparecen a continuación termina con una o dos llamadas que realizan la tarea, por lo que la capa de agente nunca está lejos del lugar donde has aprendido la tarea.
