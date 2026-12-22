---
slug: 013-contributing
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 013 — Aporte ideas, incidencias y código

**En resumen.** Hey Listen es gratuito y de dominio público, y se aceptan contribuciones de cualquier envergadura: un informe de error, una idea para una nueva función o un cambio en el código mediante una solicitud de incorporación de cambios. Puede trabajar manualmente o delegar la tarea a un agente de IA; el repositorio está preparado para ambas opciones.

## Notifique un problema o proponga una funcionalidad

Abra una [incidencia](https://github.com/anvlkv/hey-listen/issues). Un informe útil indica lo que ha hecho, lo que esperaba, lo que ha ocurrido y la versión de la aplicación, que encontrará en **Ayuda → Acerca de**. Un breve archivo de audio o un proyecto `.heyl` ([009](009_projects.md)) suele explicar el caso más rápidamente que las palabras.

En el caso de una funcionalidad, describa el problema antes que la solución. Lo que se va a desarrollar, así como las restricciones de diseño que lo rodean, se recogen en la [hoja de ruta](../development/000_roadmap.md) y en las notas de diseño que la acompañan, por lo que una propuesta que se ajuste a un hito abierto resulta más fácil de aceptar.

## Envíe una modificación del código

Abra una [solicitud de incorporación](https://github.com/anvlkv/hey-listen/pulls). Las pequeñas correcciones —un error tipográfico, un enlace roto, un error evidente— pueden enviarse directamente como solicitud de incorporación. Para cualquier cambio de mayor envergadura, o para un cambio en el comportamiento, abra primero una incidencia para que se acuerde el diseño antes de comenzar el trabajo.

En la solicitud de incorporación de cambios (PR), describa el problema, el cambio y exactamente qué ha ejecutado. Indique qué es lo que no ha validado. Un cambio en la interfaz de usuario sin una captura de pantalla del antes y el después resulta difícil de revisar.

## Trabaje con un agente

El repositorio está diseñado para ser editado por agentes de IA, y los mantenedores trabajan de esa manera.

1. Proporcione a su agente [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Este contiene las reglas del proyecto, el formato del archivo y la tabla de validación.
2. Las habilidades del repositorio se encuentran bajo [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills): `audio-analysis` (la capa de agente de este manual), `i18n` y las habilidades de vídeo `remotion-*`. Las habilidades de biblioteca enumeradas en `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro` y `tauri-webdriver-e2e` — se instalan de forma global.
3. Un buen agente sigue el ciclo propio del proyecto: lea la hoja de ruta y la nota de diseño correspondiente al área, cargue la habilidad adecuada **antes** de abordar ese dominio, realice el cambio mínimo, ejecute la validación de lo que ha cambiado e informe del resultado.
4. Revise lo que haya generado tal y como lo haría con cualquier parche. Usted es responsable de lo que envíe.

## Trabajar manualmente

1. Haga un fork del repositorio y cree una rama a partir de `main`.
2. Siga [000](000_install.md) para configurarlo y compilarlo. El trabajo en la interfaz de usuario, que se realiza únicamente en el navegador, solo requiere `npm run dev` y, a continuación, `http://localhost:1420/preview.html`.
3. Realice un cambio específico en la estructura y el estilo existentes: nada de refactorizaciones indiscriminadas ni nuevas dependencias, a menos que la tarea lo justifique.
4. Compruebe el alcance de los cambios y, a continuación, abra la solicitud de incorporación de cambios (PR).

## Convenciones

Estas reglas se aplican mediante la integración continua (CI) y se resumen a partir de `AGENTS.md`:

- **Mantenga el contador en verde.** Los archivos fuente deben tener menos de 400 líneas; el límite en [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) solo se reduce progresivamente, así que divida el archivo en lugar de aumentar su tamaño.
- **No se admiten bloques copiados.** Una segunda copia implica extraer una función auxiliar. La «puerta de clonación» funciona como un trinquete: corrija el clon y reduzca `threshold` en [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) en el mismo cambio.
- **Una lista, un lugar.** Elija el propietario —una enumeración, un documento, un tipo— y haga que todo lo demás lo enlace o lo importe. Cuando dos superficies deban coincidir, añada una prueba en lugar de un comentario.
- **Identificadores tipados, no cadenas de caracteres.** Analice un identificador una sola vez en el límite y, a continuación, utilice la enumeración en todo el código interno; nunca añada un `String` paralelo.
- **Los archivos se generan automáticamente.** `src/bindings/` proviene de `cargo test` (ts-rs): nunca lo edite manualmente y confirme el resultado regenerado cuando cambie un tipo de límite.
- **Traduzca el texto nuevo.** Cada cadena visible para el usuario sigue la habilidad `i18n`.

## Qué debe ejecutar antes de enviar una solicitud de incorporación de cambios (PR)

Ejecute el comando más específico que cubra el cambio y, a continuación, deténgase. Un comando por cada aspecto concreto: no vuelva a ejecutar el mismo comando.

| Ha cambiado | Ejecutar |
| --- | --- |
| Tipos o lógica de front-end | `npm run typecheck`; un ayudante puro también obtiene `npm run test:unit -- src/tests/<suite>.test.ts` |
| Lógica de Rust | `cargo check` en `src-tauri/`; añada `cargo test -p <crate> <filter>` para las pruebas modificadas |
| Un tipo de límite (IPC / proyecto) | `cargo test` — se regenera como `src/bindings/`; envíe el resultado |
| Solo interfaz de usuario, maquetación o CSS | `npm run dev`, luego `http://localhost:1420/preview.html` |
| Página de inicio, páginas de manual, hoja de ruta, agradecimientos | `npm run check:landing`; `npm run build:landing` |
| Comportamiento visible de extremo a extremo | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| Lint / formato / duplicados / tamaño | el script `maid:*` correspondiente; `npm run maid` completo una vez antes de pasar el relevo |

Ejecute `npm run build` únicamente cuando el propio paquete sea relevante; la ausencia de `dist/` bloquea `cargo check`.

## Licencia de las contribuciones

Hey Listen se publica bajo la [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE), una dedicación al dominio público. Al contribuir, acepta que su contribución se dedique al dominio público en los mismos términos.
