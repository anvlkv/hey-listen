---
slug: 000-install
locale: zh-CN
sourceCommit: 028fffc
status: machine-translated
---

# 000 — 安装及从源代码构建

**简而言之。** Hey Listen 是一款适用于 macOS、Windows 和 Linux 的桌面应用程序。您可以从 GitHub Releases 下载适用于您平台的打包版本，或者使用 Rust 和 Node.js 根据源代码自行构建。

## 安装发布版本

1. 打开 [最新版本](https://github.com/anvlkv/hey-listen/releases/latest)。
2. 请在 *Assets* 部分下载适用于您平台的安装包：

   | 平台 | 软件包 |
   | --- | --- |
   | macOS（Apple Silicon） | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` 或 `.AppImage` |

3. 安装它——在 macOS 上将应用程序拖放到 *应用程序* 文件夹中，在 Windows 上运行安装程序，或在 Linux 上安装软件包——然后打开它。

macOS 版本目前尚未经过签名或公证，因此首次启动时会出现“Apple 无法验证……是否含有可能损害您的 Mac 的恶意软件”的提示。请按照 [Apple 的说明](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac) 打开 **系统设置 → 隐私与安全**，允许该应用运行，然后重新启动它。

已安装的版本可通过 **“帮助 → 检查更新…”** 自动更新，该功能会读取随每次发布发布的 `latest.json` 源。同一菜单还可安装命令行工具 ([010](010_appearance_and_log.md))。

## 从源代码构建

要求：

- Rust 1.90+
- Node.js 22.19+
- 仅限 Linux：来自 Ubuntu 24.04 或更高版本的 Tauri 和音频后端开发头文件：

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

然后，在仓库根目录下：

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

必须在执行**任何** `cargo` 命令之前运行 `npm run sidecar`，因为 Tauri 会在每次调用 cargo 时解析 `bundle.externalBin`，而不仅仅是在 `tauri build` 时。生成的打包文件将位于 `src-tauri/target/release/bundle/`。

## 进阶 — 您正在安装的内容

该桌面应用是三个二进制文件之一；另外两个文件与其一同发布：

- **`hey-listen`** — 指窗口，以及在启用时指应用内的 MCP 服务器。
- **`hey-listen-cli`** — 批处理引擎及无头 stdio MCP 入口。
- **`heylisten-mcp`** — 连接运行中应用程序 MCP 服务器的 stdio 桥接器。

[开发笔记 007](../development/007_cli-gui-mcp-separation.md) 解释了这种拆分。CLI 和桥接组件由 `npm run sidecar` 分阶段发布，因此源代码构建中也包含它们。

## 使用代理

安装过程无需调用 MCP —— 但一旦应用程序打开，便由代理进行驱动。 在工具栏中打开 **AI**，选择 **MCP** 让外部代理连接到该应用，或选择 **Agent** 与内置代理进行对话 ([016](016_agent.md))；[驱动分析引擎](audio-analysis/SKILL.md) 介绍了两种外部交互方式（实时应用或无头模式）以及入门指南。
