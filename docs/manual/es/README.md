---
slug: readme
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# Hey Listen — manual de usuario

Hey Listen mide un sonido y guarda lo que aprende junto a él. Este manual sigue el esquema de la aplicación que puede abrir hoy mismo, con una tarea por capítulo.

## Comience con la pregunta

| Usted desea… | Leer |
| --- | --- |
| Instale Hey Listen o compílelo a partir del código fuente | [000](000_install.md) |
| Vea un análisis completo, de principio a fin | [012](012_tutorial.md) |
| Divida las bandas con un filtro de salidas múltiples y represéntelas en un gráfico | [015](015_advanced_analysis.md) |
| Localice dónde ocurre algo en una grabación | [001](001_shell.md), luego [003](003_timeline.md) |
| Descubra cómo suena un momento a través de las cifras | [005](005_analyzers.md) |
| Limpie o aísle parte de la señal | [004](004_graphs.md) |
| Combine analizadores, código y gráficos en un único gráfico | [014](014_analysis-graphs.md) |
| Conserve la decisión que haya tomado, junto con sus fundamentos | [006](006_annotations.md) |
| Compare una grabación con otra | [007](007_compare.md) |
| Escuche la ventana y trabaje sin el ratón | [008](008_preview.md) |
| Guarde el proyecto o transfiera los datos a otro lugar | [009](009_projects.md) |
| Incorpore el audio o créelo | [002](002_sources.md) |
| Deje que un agente realice la primera revisión | [el agente integrado](016_agent.md), la sección *Con un agente* de cualquier capítulo y, a continuación, [la referencia del agente](audio-analysis/SKILL.md) |
| Notifique un error, proponga una función o envíe un parche | [013](013_contributing.md) |

## Estructura de cada capítulo

Lea la introducción una vez; después, vaya directamente a la sección que necesite. La sección central recibe su nombre por la tarea que realiza, no por una etapa fija.

| Capa | Qué le ofrece |
| --- | --- |
| **En resumen** | La pregunta a la que responde el capítulo, en unas pocas frases. |
| **La tarea** (con el nombre del capítulo) | Los pasos necesarios para realizar el trabajo, en el orden en que deben llevarse a cabo. |
| **Avanzado — opciones y teclas** | Todos los controles de esa zona y únicamente los atajos que le pertenecen. |
| **Con un agente** | El agente integrado y las herramientas del Protocolo de Contexto del Modelo (MCP) que realizan la misma función. |
| **Desde la línea de comandos** | El comando `hey-listen-cli` para un lote, un script o la integración continua (CI). |

El agente es opcional: un cliente MCP externo puede controlar la aplicación, o bien el **agente integrado** puede mantener una conversación con usted en la ventana dentro del espacio de trabajo que elija ([016](016_agent.md)). El uso manual de la ventana y de la CLI es completo por sí mismo. Cuando interviene un modelo —los analizadores psicoacústicos—, el manual lo indica y explica de qué depende el valor numérico.

## Capítulos

| Capítulo | Respuestas |
| --- | --- |
| [000 — Instalación y compilación a partir del código fuente](000_install.md) | Dónde obtener la aplicación y cómo compilarla usted mismo |
| [001 — Familiarícese con la ventana](001_shell.md) | Qué contiene cada sección y cómo se comportan las pestañas |
| [002 — Abrir, grabar o sintetizar una fuente](002_sources.md) | De dónde procede el audio y dónde se almacena |
| [003 — Plantee la pregunta en la línea de tiempo](003_timeline.md) | Qué es la ventana de análisis; zoom, canales, ajuste |
| [004 — Dar forma al sonido](004_graphs.md) | Filtro, Synth, subsistemas e intercambio DOT |
| [005 — Mida lo que contiene la ventana](005_analyzers.md) | Qué herramienta responde a qué pregunta y cómo interpretarla |
| [006 — Guarde lo que encuentre](006_annotations.md) | Anotaciones: la nota, los valores congelados, el historial |
| [007 — Comparar dos proyectos](007_compare.md) | A/B y Δ, alineación y cuándo un delta no es fiable |
| [008 — Escuche y conduzca con el teclado](008_preview.md) | Transporte, velocidad, atajos y reasignación de teclas |
| [009 — Conservar, deshacer y extraer los datos](009_projects.md) | El archivo `.heyl`, deshacer, exportación a JSON/CSV/PNG/audio |
| [010 — Cambiar el aspecto, actualizar, leer el registro](010_appearance_and_log.md) | Temas, actualizaciones, instalación de la CLI, registro de la aplicación |
| [011 — Cuando algo sale mal](011_errors.md) | Dónde se produce un error y cómo solucionarlo |
| [012 — Realice un análisis de principio a fin](012_tutorial.md) | Los capítulos en orden: una grabación, una pregunta, una ronda |
| [013 — Aporte ideas, problemas y código](013_contributing.md) | Incidencias, solicitudes de incorporación de cambios y colaboración con un agente |
| [014 — Crear analizadores, código y gráficos](014_analysis-graphs.md) | Un gráfico tipado: nodos del analizador, código Rhai, gráfico y receptores de exportación |
| [015 — Análisis avanzado: divida las bandas y represente gráficamente la llamada](015_advanced_analysis.md) | Un caso real: un filtro de salidas múltiples y un gráfico de análisis de una grabación de un pájaro |
| [016 — Trabajar con el agente integrado](016_agent.md) | Modo de agente: proveedor, modelo, espacio de trabajo, Chat e Historial, cooperativo |

El 012 es un capítulo de síntesis, no una nueva sección: recorre un único análisis desde «¿qué es este sonido?» hasta «aquí está el archivo», y enlaza con el capítulo correspondiente a cada paso.

## Un proyecto para seguir paso a paso

Los capítulos que explican el funcionamiento de la ventana también están disponibles como guía en vídeo narrada: cada uno se reproduce junto con la aplicación en ejecución, con subtítulos, atajos de teclado y el cursor real. Se graba desde la propia aplicación, por lo que no puede desviarse de la página escrita. También hay dos vídeos más largos: [Realice un análisis de principio a fin](012_tutorial.md), que recorre los capítulos en orden, y [Divida las bandas y represente gráficamente la llamada](015_advanced_analysis.md), un caso avanzado sobre la grabación de un pájaro; ambos también están transcritos, por lo que puede seguirlos sin sonido.

Los ejemplos proceden de una grabación: un preludio de Grieg con un bucle de 31 segundos que constituye la ventana de análisis, y las anotaciones que explican por qué se eligió ese bucle. Cuando abra ese proyecto y siga un capítulo, los números de una imagen coincidirán con los de la siguiente. El capítulo de comparación añade un segundo proyecto, más breve, para que haya algo con lo que comparar.

## El mismo trabajo, para un agente

Un agente ejecuta el mismo motor a través del Protocolo de Contexto de Modelo (MCP) o de la CLI por lotes. La referencia para esa interfaz se encuentra en este manual, por lo que ambos nunca discrepan:

| Página | Contenido |
| --- | --- |
| [Funcionamiento del motor de análisis](audio-analysis/SKILL.md) | Qué interfaz utilizar y el flujo de trabajo que ambas comparten |
| [Servidor MCP](audio-analysis/mcp.md) | Herramientas, pestañas, ventanas, proyectos, anotaciones, exportación |
| [CLI por lotes](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analizadores](audio-analysis/analyzers.md) | Para qué sirve cada herramienta y en qué casos no es la adecuada |
| [Gráficos de filtros y sintetizadores](audio-analysis/graphs.md) | Catálogo de nodos, DOT, subsistemas, diseño de sonido |
| [Gráficos de análisis](audio-analysis/analysis-graphs.md) | Analizador → Rhai → nodos `viz:*` / `export`, DOT, `get_graph` / `set_analysis_graph` / `run_analysis_graph` |
| [Agente integrado](016_agent.md) | El agente integrado en la aplicación: ajustes, Chat/Historial, entorno de pruebas, delegación cooperativa |

Cada uno de los capítulos que figuran a continuación termina con una o dos llamadas que realizan su función, por lo que la capa de agente nunca se aleja del lugar en el que ha aprendido la tarea.
