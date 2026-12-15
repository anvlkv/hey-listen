---
slug: 013-contributing
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 013 — Aporta ideas, problemas y código

**En resumen.** Hey Listen es gratuito y de dominio público, y se aceptan colaboraciones de cualquier tipo: ya sea un informe de error, una sugerencia de funcionalidad o una modificación del código mediante una solicitud de incorporación de cambios. Puedes trabajar manualmente o delegar la tarea a un agente de IA; el repositorio está diseñado para ambas opciones.

## Informar de un problema o proponer una función

Abre una [incidencia](https://github.com/anvlkv/hey-listen/issues). Un informe útil debe indicar lo que has hecho, lo que esperabas que pasara, lo que ha ocurrido y la versión de la aplicación, que encontrarás en **Ayuda → Acerca de**. Un breve archivo de audio o un proyecto `.heyl` ([009](009_projects.md)) suele explicar el caso más rápido que las palabras.

En el caso de una funcionalidad, describe primero el problema y luego la solución. Lo que se va a desarrollar y las restricciones de diseño que lo rodean se recogen en la [hoja de ruta](../development/000_roadmap.md) y en las notas de diseño que la acompañan, por lo que es más fácil aceptar una propuesta que se ajuste a un hito abierto.

## Enviar un cambio de código

Abre una [solicitud de incorporación](https://github.com/anvlkv/hey-listen/pulls). Las correcciones menores —un error ortográfico, un enlace roto, un error evidente— pueden enviarse directamente como solicitud de incorporación. Para cualquier cambio más importante, o para modificar el comportamiento del sistema, abre primero una incidencia para que se acuerde el diseño antes de empezar a trabajar.

En el informe de pruebas, describe el problema, el cambio y exactamente qué pruebas has ejecutado. Indica qué es lo que no has validado. Es difícil revisar un cambio en la interfaz de usuario sin capturas de pantalla del antes y el después.

## Trabaja con un agente

El repositorio está diseñado para que lo editen agentes de IA, y los responsables de su mantenimiento trabajan de esa manera.

1. Proporciona a tu agente [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Este contiene las reglas del proyecto, la estructura de los archivos y la tabla de validación.
2. Las habilidades del repositorio se encuentran en [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills): `audio-analysis` (la capa de agentes de este manual), `i18n` y las habilidades de vídeo `remotion-*`. Las habilidades de biblioteca enumeradas en `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro` y `tauri-webdriver-e2e` — se instalan de forma global.
3. Un buen agente sigue el ciclo propio del proyecto: lee la hoja de ruta y la nota de diseño correspondiente al área, carga la habilidad adecuada **antes** de intervenir en ese ámbito, realiza el cambio mínimo, ejecuta la validación de lo que ha cambiado e informa del resultado.
4. Revisa el resultado como lo harías con el parche de cualquier otra persona. Eres responsable de lo que envíes.

## Trabajar manualmente

1. Crea una copia del repositorio y crea una rama a partir de `main`.
2. Sigue [000](000_install.md) para configurar y compilar. Para trabajar con la interfaz de usuario solo en el navegador, solo necesitas `npm run dev` y, a continuación, `http://localhost:1420/preview.html`.
3. Realiza cambios específicos en la estructura y el estilo actuales: nada de refactorizaciones a la ligera, ni nuevas dependencias a menos que la tarea lo justifique.
4. Comprueba el ámbito que ha cambiado y, a continuación, abre la solicitud de incorporación de cambios.

## Convenciones

Estas normas las aplica CI y se resumen a partir de `AGENTS.md`:

- **Mantén el archivo «maid» corto.** Los archivos fuente deben tener menos de 400 líneas; el límite en [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) solo se va reduciendo, así que divide el archivo en lugar de aumentar su tamaño.
- **No se permiten bloques copiados.** Una segunda copia implica extraer un elemento auxiliar. La puerta de clonación funciona como un trinquete: fija el clon y reduce `threshold` en [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) en el mismo cambio.
- **Una lista, un lugar.** Elige el elemento principal —una enumeración, un documento, un tipo— y haz que todo lo demás lo enlace o lo importe. Cuando dos elementos deban coincidir, añade una prueba en lugar de un comentario.
- **Identificadores de tipo, no cadenas.** Analiza un identificador una sola vez en el límite y, a continuación, utiliza la enumeración en todo el código interno; nunca añadas un `String` paralelo.
- **Se generan los archivos correspondientes.** `src/bindings/` proviene de `cargo test` (ts-rs): nunca lo edites manualmente y confirma el resultado regenerado cuando cambie un tipo de límite.
- **Traducir el nuevo texto.** Cada cadena visible para el usuario sigue la habilidad `i18n`.

## Qué hay que hacer antes de batir un récord personal

Ejecuta el comando más específico que cubra el cambio y, a continuación, detente. Un comando por cada aspecto: no vuelvas a ejecutar la misma comprobación.

| Has cambiado | Correr |
| --- | --- |
| Tipos o lógica del front-end | `npm run typecheck`; una función auxiliar pura también obtiene `npm run test:unit -- src/tests/<suite>.test.ts` |
| Lógica de Rust | `cargo check` en `src-tauri/`; suma `cargo test -p <crate> <filter>` por las pruebas realizadas |
| Un tipo de límite (IPC / proyecto) | `cargo test` — se regenera `src/bindings/`; confirma el resultado |
| Solo interfaz de usuario, diseño o CSS | `npm run dev`, luego `http://localhost:1420/preview.html` |
| Página de inicio, páginas de manual, hoja de ruta, agradecimientos | `npm run check:landing`; `npm run build:landing` |
| Comportamiento visible de extremo a extremo | `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts` |
| Lint / formato / duplicados / tamaño | el script correspondiente `maid:*`; `npm run maid` completo una vez antes de pasar el relevo |

Ejecuta `npm run build` solo cuando el propio paquete sea relevante; si falta un `dist/`, se bloquea `cargo check`.

## Licencia de las contribuciones

«Hey Listen» se publica bajo la [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE), una dedicación al dominio público. Al contribuir, aceptas que tu contribución se dedique al dominio público en los mismos términos.
