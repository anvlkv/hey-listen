---
slug: 000-install
locale: ko
sourceCommit: ce35021
status: machine-translated
---

# 000 — 설치하고, 소스 코드에서 빌드하기

**간단히 말해서.** Hey Listen은 macOS, Windows, Linux용 데스크톱 애플리케이션입니다. GitHub Releases에서 사용 중인 플랫폼에 맞는 번들을 다운로드하거나, Rust와 Node.js를 사용하여 소스 코드로부터 직접 빌드할 수 있습니다.

## 릴리스 설치하기

1. [최신 버전](https://github.com/anvlkv/hey-listen/releases/latest)을(를) 열어보세요.
2. *Assets*에서 사용 중인 플랫폼에 맞는 번들을 다운로드하세요:

   | 플랫폼 | 번들 |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (인텔) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` 또는 `.AppImage` |

3. 설치한 후 — macOS에서는 앱을 *응용 프로그램* 폴더로 드래그하고, Windows에서는 설치 프로그램을 실행하고, Linux에서는 패키지를 설치한 뒤 — 앱을 실행하세요.

macOS 빌드는 아직 서명되거나 공증되지 않았기 때문에, 처음 실행 시 “Apple에서 …에 Mac에 해를 끼칠 수 있는 악성 코드가 없는지 확인할 수 없습니다”라는 메시지와 함께 실행이 차단됩니다. [Apple의 안내](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac)에 설명된 대로 **시스템 설정 → 개인정보 보호 및 보안**을 열고, 해당 앱을 허용한 후 다시 실행하십시오.

설치된 버전은 **도움말 → 업데이트 확인…**을 통해 자동으로 업데이트되며, 이 기능은 매 릴리스 시 게시되는 `latest.json` 피드를 참조합니다. 동일한 메뉴를 통해 명령줄 도구([010](010_appearance_and_log.md))를 설치할 수도 있습니다.

## 소스 코드에서 빌드하기

요구 사항:

- Rust 1.90 이상
- Node.js 22.19 이상
- 리눅스 전용: Ubuntu 24.04 이상 버전의 Tauri 및 오디오 백엔드 개발 헤더:

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

그런 다음, 저장소 루트 디렉터리에서:

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar`은 **어떤** `cargo` 명령어보다 먼저 실행되어야 합니다. Tauri는 `tauri build`에서만 `bundle.externalBin`를 해결하는 것이 아니라, cargo가 호출될 때마다 `bundle.externalBin`를 해결하기 때문입니다. 완성된 번들은 `src-tauri/target/release/bundle/`에 저장됩니다.

## 고급 — 설치 대상

이 데스크톱 앱은 세 개의 바이너리 파일 중 하나이며, 나머지 두 개는 이 앱과 함께 제공됩니다:

- **`hey-listen`** — 창, 그리고 활성화된 경우 앱 내 MCP 서버.
- **`hey-listen-cli`** — 배치 엔진 및 헤드리스 stdio MCP 항목.
- **`heylisten-mcp`** — 실행 중인 앱의 MCP 서버로 연결되는 stdio 브리지.

[개발 노트 007](../development/007_cli-gui-mcp-separation.md)에서 이 분할에 대해 설명하고 있습니다. CLI와 브리지는 `npm run sidecar`에 포함되어 있으므로, 소스 빌드에도 이들이 포함됩니다.

## 에이전트를 통해

설치 시 MCP 호출이 필요하지 않지만, 앱이 실행되면 에이전트가 이를 제어합니다. 에이전트 팝오버에서 MCP를 활성화한 다음, 에이전트를 해당 앱으로 지정하세요. [분석 엔진 제어](audio-analysis/SKILL.md)에서는 두 가지 환경(실시간 앱 또는 헤드리스)과 시작 방법에 대해 설명합니다.
