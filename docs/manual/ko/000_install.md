---
slug: 000-install
locale: ko
sourceCommit: 028fffc
status: machine-translated
---

# 000 — 설치 및 소스 코드 빌드

**간단히 말해서.** Hey Listen은 macOS, Windows 및 Linux용 데스크톱 애플리케이션입니다. GitHub 릴리스에서 사용 중인 플랫폼에 맞는 번들을 다운로드하거나, Rust와 Node.js를 사용하여 소스 코드에서 직접 빌드하세요.

## 릴리스 설치하기

1. [최신 릴리스](https://github.com/anvlkv/hey-listen/releases/latest)를 열어보세요.
2. *Assets* 섹션에서 사용 중인 플랫폼에 맞는 번들을 다운로드하세요:

   | 플랫폼 | 번들 |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` 또는 `.AppImage` |

3. 설치 후 — macOS에서는 앱을 *응용 프로그램* 폴더로 드래그하고, Windows에서는 설치 프로그램을 실행하며, Linux에서는 패키지를 설치한 뒤 — 앱을 실행하세요.

macOS 빌드는 아직 서명되거나 공증되지 않았기 때문에, 처음 실행 시 “Apple은 …이(가) Mac에 해를 끼칠 수 있는 악성 코드가 없음을 확인할 수 없습니다”라는 메시지와 함께 실행이 차단됩니다. [Apple의 지침](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac)에 설명된 대로 **시스템 환경설정 → 개인정보 보호 및 보안**을 열고, 앱을 허용한 후 다시 실행하십시오.

설치된 버전은 **도움말 → 업데이트 확인…**을 통해 자동으로 업데이트되며, 이 기능은 매 릴리스 시 게시되는 `latest.json` 피드를 읽어옵니다. 동일한 메뉴를 통해 명령줄 도구([010](010_appearance_and_log.md))도 설치할 수 있습니다.

## 소스 코드에서 빌드하기

요구 사항:

- Rust 1.90 이상
- Node.js 22.19 이상
- Linux 전용: Ubuntu 24.04 이상 버전의 Tauri 및 오디오 백엔드 개발 관련 헤더:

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

이 데스크톱 앱은 세 가지 바이너리 중 하나이며, 나머지 두 개는 이 앱과 함께 제공됩니다:

- **`hey-listen`** — 창, 그리고 활성화된 경우 앱 내 MCP 서버를 의미합니다.
- **`hey-listen-cli`** — 배치 엔진 및 헤드리스 stdio MCP 항목.
- **`heylisten-mcp`** — 실행 중인 앱의 MCP 서버로 연결되는 stdio 브리지입니다.

[개발 노트 007](../development/007_cli-gui-mcp-separation.md)에서 이러한 분할에 대해 설명하고 있습니다. CLI와 브리지는 `npm run sidecar`에 포함되어 있으므로, 소스 코드를 통해 빌드할 경우에도 이 두 구성 요소가 포함됩니다.

## 에이전트 사용 시

설치 시에는 MCP 호출이 필요하지 않지만, 앱이 실행되면 에이전트가 앱을 제어합니다. 툴바에서 **AI**를 열고 **MCP**를 선택하여 외부 에이전트를 앱에 연결하거나, **Agent**를 선택하여 내장 에이전트([016](016_agent.md))와 대화할 수 있습니다. [분석 엔진 구동](audio-analysis/SKILL.md)에서는 두 가지 외부 인터페이스(실시간 앱 또는 헤드리스)와 시작 방법에 대해 설명합니다.
