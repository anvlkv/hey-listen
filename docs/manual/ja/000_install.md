---
slug: 000-install
locale: ja
sourceCommit: 028fffc
status: machine-translated
---

# 000 — インストール、およびソースからのビルド

**要するに。** Hey Listenは、macOS、Windows、およびLinux向けのデスクトップアプリケーションです。GitHub Releasesからご使用のプラットフォーム用のバンドルを入手するか、RustとNode.jsを使用してソースコードからご自身でビルドしてください。

## リリースのインストール

1. [最新リリース](https://github.com/anvlkv/hey-listen/releases/latest)を開いてください。
2. *Assets* から、お使いのプラットフォーム用のバンドルをダウンロードしてください：

   | プラットフォーム | バンドル |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` または `.AppImage` |

3. インストール方法 — macOS ではアプリを *アプリケーション* フォルダにドラッグし、Windows ではインストーラーを実行し、Linux ではパッケージをインストールして、アプリを起動してください。

macOS 版は現時点で署名も公証もされていないため、初回起動時に「Apple は … に、お使いの Mac に損害を与える可能性のあるマルウェアが含まれていないことを確認できませんでした」というメッセージが表示され、起動がブロックされます。[Apple の手順](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac) に記載されている通り、**システム設定 → プライバシーとセキュリティ** を開き、アプリを許可してから、再度起動してください。

インストール済みのコピーは、**「ヘルプ」→「更新を確認…」**から自動的に更新されます。このメニューは、リリースごとに公開される `latest.json` フィードを読み取ります。また、同じメニューからコマンドラインツール ([010](010_appearance_and_log.md)) をインストールすることもできます。

## ソースからビルドする

要件：

- Rust 1.90 以降
- Node.js 22.19 以降
- Linux のみ：Ubuntu 24.04 以降における Tauri およびオーディオバックエンドの開発用ヘッダー：

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

その後、リポジトリのルートディレクトリから：

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar`は、**いかなる** `cargo`コマンドよりも先に実行する必要があります。これは、Tauriが`tauri build`だけでなく、cargoが呼び出されるたびに`bundle.externalBin`を解決するためです。完成したバンドルは`src-tauri/target/release/bundle/`に配置されます。

## 上級者向け — インストール内容について

デスクトップアプリは3つのバイナリのうちの1つであり、他の2つはそれに併せて同梱されています：

- **`hey-listen`** — ウィンドウ、および有効化されている場合はアプリ内の MCP サーバーを指します。
- **`hey-listen-cli`** — バッチエンジンおよびヘッドレス stdio MCP エントリです。
- **`heylisten-mcp`** — 実行中のアプリの MCP サーバーへの stdio ブリッジです。

[開発ノート 007](../development/007_cli-gui-mcp-separation.md) では、この分割について説明しています。CLI とブリッジは `npm run sidecar` によってステージングされるため、ソースからのビルドにもこれらが含まれます。

## エージェントを使用する場合

インストールにはMCPの呼び出しは必要ありませんが、アプリが起動すると、エージェントが操作を行います。 ツールバーで**AI**を開き、**MCP**を選択して外部エージェントをアプリに接続するか、**Agent**を選択して組み込みエージェントとチャットしてください ([016](016_agent.md))；[分析エンジンの操作](audio-analysis/SKILL.md) では、2つの外部インターフェース（ライブアプリまたはヘッドレス）と、その始め方について解説しています。
