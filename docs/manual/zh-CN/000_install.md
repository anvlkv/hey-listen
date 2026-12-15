---
slug: 000-install
locale: zh-CN
sourceCommit: ce35021
status: machine-translated
---

# 000 — 安装并从源代码编译

**简而言之。** Hey Listen 是一款适用于 macOS、Windows 和 Linux 的桌面应用程序。您可以从 GitHub Releases 下载适合您平台的打包版本，或者使用 Rust 和 Node.js 根据源代码自行编译。

## 安装一个版本

1. 打开 [最新版本](https://github.com/anvlkv/hey-listen/releases/latest)。
2. 请在“资源”下下载适用于您所在平台的资源包：

   | 平台 | 捆绑包 |
   | --- | --- |
   | macOS（Apple Silicon） | `.dmg`, `aarch64-apple-darwin` |
   | macOS（英特尔） | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` 或 `.AppImage` |

3. 安装它——在 macOS 上将应用程序拖放到 *应用程序* 文件夹中，在 Windows 上运行安装程序，或在 Linux 上安装该软件包——然后打开它。

macOS 版本尚未经过签名或公证，因此首次启动时会因“Apple 无法验证……是否不含可能损害您的 Mac 的恶意软件”而被阻止。 请打开 **“系统设置” → “隐私与安全”**，允许该应用访问，然后按照 [Apple 的说明](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac) 中的步骤重新启动应用。

已安装的版本可通过 **“帮助” → “检查更新…”** 进行自动更新，该功能会读取随每次发布发布的 `latest.json` 更新源。同一菜单还可安装命令行工具 ([010](010_appearance_and_log.md))。

## 从源代码编译

要求：

- Rust 1.90+
- Node.js 22.19 及以上版本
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

`npm run sidecar` 必须在 **任何** `cargo` 命令之前执行，因为 Tauri 会在每次调用 cargo 时解析 `bundle.externalBin`，而不仅仅是在 `tauri build` 时。生成的包会存放在 `src-tauri/target/release/bundle/` 中。

## 高级 — 您正在安装的内容

该桌面应用程序是三个二进制文件之一；另外两个与它一同发布：

- **`hey-listen`** — 窗口，以及启用时的应用内 MCP 服务器。
- **`hey-listen-cli`** — 批处理引擎和无头 stdio MCP 条目。
- **`heylisten-mcp`** — 连接正在运行的应用程序的 MCP 服务器的 stdio 桥接器。

[开发说明 007](../development/007_cli-gui-mcp-separation.md) 解释了这一拆分。CLI 和桥接组件由 `npm run sidecar` 分阶段发布，因此源代码构建中也包含它们。

## 通过经纪人

安装无需调用 MCP —— 但一旦应用打开，便由代理来驱动它。在代理的弹出窗口中启用 MCP，然后将代理指向该应用；[驱动分析引擎](audio-analysis/SKILL.md) 介绍了两种场景（实时应用或无头模式）以及如何开始。
