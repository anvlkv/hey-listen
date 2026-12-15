---
slug: 000-install
locale: ja
sourceCommit: ce35021
status: machine-translated
---

# 000 — インストールし、ソースからビルドする

**簡単に言うと。** 「Hey Listen」は、macOS、Windows、Linux向けのデスクトップアプリケーションです。GitHub Releasesからご使用のプラットフォーム用のバンドルを入手するか、RustとNode.jsを使ってソースコードから自分でビルドしてください。

## リリースをインストールする

1. [最新リリース](https://github.com/anvlkv/hey-listen/releases/latest)を開いてください。
2. *アセット* から、お使いのプラットフォーム用のバンドルをダウンロードしてください：

   | プラットフォーム | バンドル |
   | --- | --- |
   | macOS（Apple Silicon） | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` または `.AppImage` |

3. インストールします（macOSではアプリを「アプリケーション」フォルダにドラッグし、Windowsではインストーラを実行し、Linuxではパッケージをインストールします）。その後、アプリを開きます。

macOS版はまだ署名も公証もされていないため、初回起動時に「Appleは、…にMacに損害を与える可能性のあるマルウェアが含まれていないことを確認できませんでした」というメッセージが表示され、起動がブロックされます。 [Appleの指示](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac)に記載されているように、**「システム設定」→「プライバシーとセキュリティ」**を開き、アプリを許可してから、再度起動してください。

インストール済みのコピーは、**[ヘルプ] → [更新の確認…]** から自動的に更新されます。この機能は、各リリースごとに公開される `latest.json` フィードを読み取ります。また、このメニューからコマンドラインツール ([010](010_appearance_and_log.md)) をインストールすることもできます。

## ソースからビルドする

要件：

- Rust 1.90以降
- Node.js 22.19 以降
- Linuxのみ：Ubuntu 24.04以降に含まれるTauriおよびオーディオバックエンドの開発用ヘッダー：

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

次に、リポジトリのルートディレクトリから：

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar`は、**いかなる**`cargo`コマンドよりも先に実行する必要があります。これは、Tauriが`tauri build`だけでなく、cargoが呼び出されるたびに`bundle.externalBin`を解決するためです。完成したバンドルは`src-tauri/target/release/bundle/`に配置されます。

## 上級者向け — インストールする内容

デスクトップアプリは3つのバイナリのうちの1つであり、他の2つはこれと一緒に同梱されています：

- **`hey-listen`** — ウィンドウ、および有効になっている場合のアプリ内MCPサーバー。
- **`hey-listen-cli`** — バッチエンジンおよびヘッドレス stdio MCP エントリ。
- **`heylisten-mcp`** — 実行中のアプリのMCPサーバーへのstdioブリッジ。

[開発ノート 007](../development/007_cli-gui-mcp-separation.md)でこの分割について説明しています。CLIとブリッジは`npm run sidecar`によって段階的に導入されるため、ソースビルドにもこれらが含まれます。

## エージェントを通じて

インストールにはMCPの呼び出しは必要ありませんが、アプリが起動すると、エージェントがそれを制御します。エージェントのポップオーバーでMCPを有効にし、エージェントをそのアプリに向けます。[分析エンジンの制御](audio-analysis/SKILL.md)では、2つの操作環境（ライブアプリまたはヘッドレス）と、その開始方法について解説しています。
