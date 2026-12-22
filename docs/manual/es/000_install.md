---
slug: 000-install
locale: es
sourceCommit: 028fffc
status: machine-translated
---

# 000 — Instalación y compilación a partir del código fuente

**En resumen.** Hey Listen es una aplicación de escritorio para macOS, Windows y Linux. Descargue el paquete correspondiente a su plataforma desde GitHub Releases o compílelo usted mismo a partir del código fuente con Rust y Node.js.

## Instale una versión

1. Abra la [última versión](https://github.com/anvlkv/hey-listen/releases/latest).
2. Descargue el paquete para su plataforma en la sección *Recursos*:

   | Plataforma | Paquete |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` o `.AppImage` |

3. Instálela —arrastre la aplicación a *Aplicaciones* en macOS, ejecute el instalador en Windows o instale el paquete en Linux— y ábrala.

Las compilaciones para macOS aún no están firmadas ni certificadas, por lo que el primer inicio se bloquea con el mensaje «Apple no ha podido verificar que … esté libre de malware que pueda dañar su Mac». Abra **Ajustes del sistema → Privacidad y seguridad**, autorice la aplicación y vuelva a iniciarla, tal y como se describe en [las instrucciones de Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

Las copias instaladas se actualizan automáticamente desde **Ayuda → Buscar actualizaciones…**, que lee el feed `latest.json` publicado con cada lanzamiento. El mismo menú instala la herramienta de línea de comandos ([010](010_appearance_and_log.md)).

## Compilar a partir del código fuente

Requisitos:

- Rust 1.90+
- Node.js 22.19+
- Solo para Linux: los encabezados de desarrollo de Tauri y del backend de audio, a partir de Ubuntu 24.04 o versiones posteriores:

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

`npm run sidecar` debe ejecutarse antes de **cualquier** comando `cargo`, ya que Tauri resuelve `bundle.externalBin` en cada invocación de cargo, no solo en `tauri build`. El paquete final se guarda en `src-tauri/target/release/bundle/`.

## Avanzado: qué está instalando

La aplicación de escritorio es uno de los tres binarios; los otros dos se incluyen junto a ella:

- **`hey-listen`**: la ventana y el servidor MCP integrado en la aplicación cuando está habilitado.
- **`hey-listen-cli`**: el motor por lotes y la entrada MCP de stdio sin interfaz gráfica.
- **`heylisten-mcp`**: un puente stdio hacia el servidor MCP de la aplicación en ejecución.

[Nota de desarrollo 007](../development/007_cli-gui-mcp-separation.md) explica esta división. La CLI y el puente se gestionan mediante `npm run sidecar`, por lo que una compilación a partir del código fuente también los incluye.

## Con un agente

La instalación no requiere ninguna llamada a MCP, pero, una vez abierta la aplicación, un agente se encarga de su funcionamiento. Abra **AI** en la barra de herramientas y seleccione **MCP** para asignar un agente externo a la aplicación, o seleccione **Agent** para chatear con el agente integrado ([016](016_agent.md)); en [Cómo manejar el motor de análisis](audio-analysis/SKILL.md) se describen las dos modalidades de uso (aplicación en tiempo real o sin interfaz gráfica) y por dónde empezar.
