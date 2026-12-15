---
slug: 000-install
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 000 — Instalar e compilar a partir do código-fonte

**Resumindo.** O Hey Listen é um aplicativo para desktop compatível com macOS, Windows e Linux. Baixe o pacote para a sua plataforma no GitHub Releases ou compile você mesmo a partir do código-fonte usando Rust e Node.js.

## Instalar uma versão

1. Abra a [versão mais recente](https://github.com/anvlkv/hey-listen/releases/latest).
2. Baixe o pacote para a sua plataforma na seção *Recursos*:

   | Plataforma | Pacote |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` ou `.AppImage` |

3. Instale-o — arraste o aplicativo para a pasta *Aplicativos* no macOS, execute o instalador no Windows ou instale o pacote no Linux — e abra-o.

As versões para macOS ainda não estão assinadas nem autenticadas; por isso, a primeira execução é bloqueada com a mensagem: “A Apple não conseguiu verificar se … está livre de malware que possa prejudicar o seu Mac”. Abra **Configurações do Sistema → Privacidade e Segurança**, autorize o aplicativo e inicie-o novamente, conforme descrito nas [instruções da Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

As cópias instaladas se atualizam por meio de **Ajuda → Verificar atualizações…**, que consulta o feed `latest.json` publicado a cada lançamento. O mesmo menu instala a ferramenta de linha de comando ([010](010_appearance_and_log.md)).

## Compilar a partir do código-fonte

Requisitos:

- Rust 1.90 ou superior
- Node.js 22.19 ou superior
- Somente para Linux: os cabeçalhos de desenvolvimento do Tauri e do backend de áudio, do Ubuntu 24.04 ou versões mais recentes:

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

Em seguida, na raiz do repositório:

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar` deve ser executado antes de **qualquer** comando `cargo`, pois o Tauri resolve `bundle.externalBin` a cada invocação do cargo, e não apenas em `tauri build`. O pacote finalizado é colocado em `src-tauri/target/release/bundle/`.

## Avançado — o que você está instalando

O aplicativo para desktop é um dos três arquivos binários; os outros dois vêm junto com ele:

- **`hey-listen`** — a janela e o servidor MCP integrado ao aplicativo, quando estiver ativado.
- **`hey-listen-cli`** — o mecanismo de processamento em lote e a entrada MCP sem interface gráfica via stdio.
- **`heylisten-mcp`** — uma ponte stdio para o servidor MCP do aplicativo em execução.

A [Nota de desenvolvimento 007](../development/007_cli-gui-mcp-separation.md) explica essa divisão. A CLI e a ponte são preparadas pelo `npm run sidecar`; portanto, uma compilação do código-fonte também as inclui.

## Por meio de um agente

A instalação não requer nenhuma chamada ao MCP — mas, assim que o aplicativo estiver aberto, ele é controlado por um agente. Habilite o MCP no popover do agente e, em seguida, direcione o agente para o aplicativo; [Como controlar o mecanismo de análise](audio-analysis/SKILL.md) aborda os dois cenários (aplicativo em execução ou sem interface gráfica) e por onde começar.
