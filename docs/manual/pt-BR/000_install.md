---
slug: 000-install
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 000 — Instale e compile a partir do código-fonte

**Resumindo.** O Hey Listen é um aplicativo de desktop para macOS, Windows e Linux. Baixe o pacote para a sua plataforma no GitHub Releases ou compile-o você mesmo a partir do código-fonte usando Rust e Node.js.

## Instale uma versão

1. Abra a [versão mais recente](https://github.com/anvlkv/hey-listen/releases/latest).
2. Baixe o pacote para sua plataforma na seção *Assets*:

   | Plataforma | Pacote |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` ou `.AppImage` |

3. Instale-o — arraste o aplicativo para *Aplicativos* no macOS, execute o instalador no Windows ou instale o pacote no Linux — e abra-o.

As compilações para macOS ainda não estão assinadas nem autenticadas; portanto, a primeira execução é bloqueada com a mensagem “A Apple não conseguiu verificar se … está livre de malware que possa danificar o seu Mac”. Abra **Configurações do Sistema → Privacidade e Segurança**, autorize o aplicativo e execute-o novamente, conforme descrito nas [instruções da Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

As cópias instaladas se atualizam automaticamente por meio de **Ajuda → Verificar atualizações…**, que lê o feed `latest.json` publicado a cada lançamento. O mesmo menu instala a ferramenta de linha de comando ([010](010_appearance_and_log.md)).

## Compilar a partir do código-fonte

Requisitos:

- Rust 1.90+
- Node.js 22.19+
- Apenas para Linux: os cabeçalhos de desenvolvimento do Tauri e do backend de áudio, a partir do Ubuntu 24.04 ou mais recente:

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

Em seguida, a partir da raiz do repositório:

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

O `npm run sidecar` deve ser executado antes de **qualquer** comando `cargo`, pois o Tauri resolve o `bundle.externalBin` a cada invocação do cargo, e não apenas no `tauri build`. O pacote finalizado fica no `src-tauri/target/release/bundle/`.

## Avançado — o que você está instalando

O aplicativo para desktop é um dos três binários; os outros dois são fornecidos junto com ele:

- **`hey-listen`** — a janela e o servidor MCP integrado ao aplicativo, quando este estiver ativado.
- **`hey-listen-cli`** — o mecanismo de processamento em lote e a entrada MCP stdio sem interface gráfica.
- **`heylisten-mcp`** — uma ponte stdio para o servidor MCP do aplicativo em execução.

[Nota de desenvolvimento 007](../development/007_cli-gui-mcp-separation.md) explica essa divisão. A CLI e a ponte são geradas pelo `npm run sidecar`, portanto, uma compilação a partir do código-fonte também as inclui.

## Com um agente

A instalação não requer nenhuma chamada ao MCP — mas, uma vez aberto o aplicativo, um agente o controla. Abra **AI** na barra de ferramentas e selecione **MCP** para direcionar um agente externo ao aplicativo, ou selecione **Agent** para conversar com o agente integrado ([016](016_agent.md)); [Como operar o mecanismo de análise](audio-analysis/SKILL.md) aborda as duas interfaces externas (aplicativo em tempo real ou headless) e por onde começar.
