---
slug: 013-contributing
locale: ko
sourceCommit: 028fffc
status: machine-translated
---

# 013 — 아이디어, 이슈, 코드를 기여해 주세요

**요약하자면.** Hey Listen은 무료이며 퍼블릭 도메인이며, 버그 보고, 기능 제안, 풀 리퀘스트 형태의 코드 수정 등 규모에 상관없이 모든 기여를 환영합니다. 직접 작업하거나 AI 에이전트에게 작업을 맡길 수 있습니다. 리포지토리는 두 가지 방식 모두를 지원하도록 구성되어 있습니다.

## 문제를 신고하거나 기능을 제안하세요

[이슈](https://github.com/anvlkv/hey-listen/issues)를 열어주세요. 유용한 보고서는 여러분이 무엇을 했는지, 무엇을 기대했는지, 실제로 어떤 일이 발생했는지, 그리고 **도움말 → 정보**에서 확인한 앱 버전을 포함해야 합니다. 짧은 오디오 파일이나 `.heyl` 프로젝트([009](009_projects.md))는 종종 말보다 더 빠르게 상황을 설명해 줍니다.

기능 제안의 경우, 해결책보다 먼저 문제를 설명해 주세요. 구현 대상과 관련 레이아웃 제약 사항은 [로드맵](../development/000_roadmap.md)과 그 옆의 디자인 노트에 명시되어 있으므로, 진행 중인 마일스톤에 부합하는 제안일수록 승인되기 쉽습니다.

## 코드 변경 사항 보내기

[풀 리퀘스트](https://github.com/anvlkv/hey-listen/pulls)를 열어주세요. 오타, 끊어진 링크, 명백한 버그와 같은 사소한 수정 사항은 바로 풀 리퀘스트로 제출할 수 있습니다. 더 큰 규모의 작업이나 동작 변경이 필요한 경우에는, 작업에 착수하기 전에 설계에 대한 합의를 도출할 수 있도록 먼저 이슈를 등록해 주세요.

풀 리퀘스트(PR)에서는 문제점, 변경 내용, 그리고 정확히 어떤 작업을 실행했는지 설명해 주세요. 검증하지 않은 부분도 명시해 주세요. 변경 전후 스크린샷이 없는 UI 변경 사항은 검토하기 어렵습니다.

## 에이전트와 함께 작업하기

이 저장소는 AI 에이전트가 편집할 수 있도록 구축되었으며, 관리자들도 그런 방식으로 작업합니다.

1. 에이전트에게 [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md)을 전달하세요. 여기에는 프로젝트 규칙, 파일 구조 및 유효성 검사 표가 포함되어 있습니다.
2. 리포지토리 내 스킬은 [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills) 아래에 위치합니다: `audio-analysis`(이 매뉴얼의 에이전트 계층), `i18n`, 그리고 `remotion-*` 비디오 스킬입니다. `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` —는 전역적으로 설치됩니다.
3. 훌륭한 에이전트는 프로젝트 고유의 루프를 따릅니다. 해당 영역에 대한 로드맵과 설계 노트를 읽고, 해당 도메인을 다루기 **전에** 일치하는 스킬을 불러온 다음, 최소한의 변경을 가하고, 변경된 부분에 대한 유효성 검사를 실행한 후 결과를 보고합니다.
4. 다른 사람이 제출한 패치를 검토하듯이, AI가 생성한 결과물을 검토해 주세요. 제출하는 내용에 대한 책임은 본인에게 있습니다.

## 수동으로 작업하기

1. 저장소를 포크하고 `main`에서 브랜치를 생성하세요.
2. [000](000_install.md)를 따라 설정하고 빌드하세요. 브라우저 전용 UI 작업의 경우 `npm run dev`만 필요하며, 그 다음에는 `http://localhost:1420/preview.html`이 필요합니다.
3. 기존 구조와 스타일에 집중적으로 수정하십시오. 무분별한 리팩토링은 피하고, 작업의 필요성이 명백하지 않은 한 새로운 의존성을 추가하지 마십시오.
4. 변경된 범위를 확인한 후 PR을 열어주세요.

## 규칙

이러한 규칙은 CI를 통해 강제 적용되며, `AGENTS.md`에서 요약한 내용은 다음과 같습니다:

- **메이드(maid)를 초록색으로 유지하세요.** 소스 파일은 400줄 이하로 유지해야 합니다. [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json)의 예산은 점점 줄어들기만 하므로, 파일 크기를 늘리기보다는 파일을 분할하세요.
- **복사된 블록은 허용되지 않습니다.** 두 번째 복사본이 있다면 헬퍼를 추출해야 합니다. 클론 게이트는 래칫 방식입니다: 클론을 수정하고, 동일한 변경 사항 내에서 [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json)의 `threshold` 값을 낮추십시오.
- **하나의 목록, 하나의 장소.** 소유자(열거형, 문서, 타입 등)를 선택하고, 나머지 모든 요소가 이를 링크하거나 가져오도록 하세요. 두 표면이 일치해야 할 때는 주석 대신 테스트를 추가하세요.
- **문자가 아닌 타입화된 ID.** 경계에서 ID를 한 번 파싱한 후, 내부적으로는 어디서나 열거형을 사용하십시오. 절대 병렬 `String`을 추가하지 마십시오.
- **생성된 파일은 생성된 것입니다.** `src/bindings/`은 `cargo test`(ts-rs)에서 비롯된 것이므로, 절대로 수동으로 편집하지 마시고, 경계 유형이 변경될 때 재생성된 결과를 커밋하십시오.
- **새로운 텍스트 번역.** 사용자에게 표시되는 모든 문자열은 `i18n` 스킬을 따릅니다.

## PR을 제출하기 전에 실행해야 할 작업

변경 사항을 처리하는 데 필요한 최소한의 명령어만 실행한 후 중단하십시오. 한 가지 문제당 하나의 명령어만 실행하고, 동일한 게이트를 다시 실행하지 마십시오.

| 다음 내용을 변경했습니다. | 실행 |
| --- | --- |
| 프론트엔드 유형 또는 로직 | `npm run typecheck`; 순수한 헬퍼도 `npm run test:unit -- src/tests/<suite>.test.ts`을 얻습니다. |
| Rust 로직 | `cargo check`을 `src-tauri/`로 변경하고, 수정된 테스트에 `cargo test -p <crate> <filter>`를 추가하세요. |
| 경계 유형 (IPC / 프로젝트) | `cargo test` — `src/bindings/`로 재생성됩니다; 결과를 커밋하세요 |
| UI, 레이아웃 또는 CSS만 | `npm run dev`, 그다음 `http://localhost:1420/preview.html` |
| 랜딩 페이지, 매뉴얼 페이지, 로드맵, 감사의 말 | `npm run check:landing`; `npm run build:landing` |
| E2E에서 가시적인 동작 | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| 린트 / 서식 / 중복 / 크기 | 일치하는 `maid:*` 스크립트; 작업을 넘기기 전에 `npm run maid`을 한 번 완전히 실행하세요 |

번들 자체가 중요한 경우에만 `npm run build`을 실행하십시오. `dist/`이 누락되면 `cargo check`가 차단됩니다.

## 기여물의 라이선스

Hey Listen은 퍼블릭 도메인 헌납인 [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE)에 따라 공개됩니다. 기여함으로써, 귀하는 귀하의 기여물이 동일한 조건으로 퍼블릭 도메인에 헌납된다는 데 동의하는 것입니다.
