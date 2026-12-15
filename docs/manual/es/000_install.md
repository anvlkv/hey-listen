---
slug: 000-install
locale: es
sourceCommit: ce35021
status: machine-translated
---

# 000 — Instalar y compilar desde el código fuente

**En resumen.** Hey Listen es una aplicación de escritorio para macOS, Windows y Linux. Descarga el paquete correspondiente a tu plataforma desde GitHub Releases o compílala tú mismo a partir del código fuente con Rust y Node.js.

## Instalar una versión

1. Abre la [última versión](https://github.com/anvlkv/hey-listen/releases/latest).
2. Descarga el paquete para tu plataforma en la sección *Recursos*:

   | Plataforma | Paquete |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` o `.AppImage` |

3. Instálala —arrastra la aplicación a *Aplicaciones* en macOS, ejecuta el instalador en Windows o instala el paquete en Linux— y ábrela.

Las versiones para macOS aún no están firmadas ni certificadas, por lo que al iniciarlas por primera vez aparece el mensaje «Apple no ha podido verificar que … esté libre de malware que pueda dañar tu Mac». Abre **Ajustes del sistema → Privacidad y seguridad**, autoriza la aplicación y vuelve a iniciarla, tal y como se describe en [las instrucciones de Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

Las copias instaladas se actualizan automáticamente desde **Ayuda → Buscar actualizaciones…**, que lee el feed `latest.json` publicado con cada lanzamiento. Desde ese mismo menú se instala la herramienta de línea de comandos ([010](010_appearance_and_log.md)).

## Compilar desde el código fuente

Requisitos:

- Rust 1.90 o superior
- Node.js 22.19 o superior
- Solo para Linux: los encabezados de desarrollo de Tauri y del backend de audio, de Ubuntu 24.04 o versiones posteriores:

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

A continuación, desde la raíz del repositorio:

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar` debe ejecutarse antes de **cualquier** comando `cargo`, ya que Tauri resuelve `bundle.externalBin` en cada invocación de cargo, no solo en `tauri build`. El paquete final se almacena en `src-tauri/target/release/bundle/`.

## Opciones avanzadas: lo que estás instalando

La aplicación de escritorio es uno de los tres archivos binarios; los otros dos se incluyen junto a ella:

- **`hey-listen`** — la ventana y el servidor MCP integrado en la aplicación, cuando está activado.
- **`hey-listen-cli`** — el motor de lotes y la entrada MCP «headless» de stdio.
- **`heylisten-mcp`**: un puente stdio hacia el servidor MCP de la aplicación en ejecución.

La [nota de desarrollo 007](../development/007_cli-gui-mcp-separation.md) explica esta división. La CLI y el puente se incluyen en `npm run sidecar`, por lo que una compilación de código fuente también los contiene.

## Con un agente

La instalación no requiere ninguna llamada al MCP, pero, una vez abierta la aplicación, es un agente el que la controla. Activa el MCP en la ventana emergente del agente y, a continuación, asigna el agente a la aplicación; en [Cómo controlar el motor de análisis](audio-analysis/SKILL.md) se explican los dos entornos (aplicación en tiempo real o sin interfaz gráfica) y cómo empezar.
