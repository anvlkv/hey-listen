---
slug: 013-contributing
locale: ko
sourceCommit: ce35021
status: machine-translated
---

# 013 — 아이디어, 문제점, 코드를 기여해 주세요

**간단히 말해서.** Hey Listen은 무료이며 퍼블릭 도메인입니다. 버그 보고, 기능 제안, 풀 리퀘스트 형태의 코드 수정 등 규모에 상관없이 모든 기여를 환영합니다. 직접 작업하셔도 되고, AI 에이전트에게 작업을 맡기셔도 됩니다. 이 저장소는 두 가지 방식 모두를 지원하도록 구성되어 있습니다.

## 문제 신고 또는 기능 제안

[이슈](https://github.com/anvlkv/hey-listen/issues)를 등록해 주세요. 유용한 보고서는 사용자가 수행한 작업, 기대했던 결과, 실제로 발생한 현상, 그리고 **도움말 → 정보**에서 확인 가능한 앱 버전을 포함해야 합니다. 짧은 오디오 파일이나 `.heyl` 프로젝트([009](009_projects.md))는 말보다 상황을 더 빠르게 설명해 주는 경우가 많습니다.

기능을 제안할 때는 해결책보다 먼저 문제를 설명하십시오. 구현 대상과 관련 레이아웃 제약 사항은 [로드맵](../development/000_roadmap.md) 및 그 옆의 설계 노트에 명시되어 있으므로, 진행 중인 마일스톤에 부합하는 제안은 승인받기 더 쉽습니다.

## 코드 변경 사항 전송

[풀 리퀘스트](https://github.com/anvlkv/hey-listen/pulls)를 생성해 주세요. 오타, 끊어진 링크, 명백한 버그와 같은 사소한 수정 사항은 바로 풀 리퀘스트로 제출해도 됩니다. 그보다 규모가 큰 작업이나 동작 변경이 필요한 경우에는, 작업에 착수하기 전에 설계에 대한 합의를 도출할 수 있도록 먼저 이슈를 생성해 주세요.

PR에서는 문제점, 변경 사항, 그리고 정확히 어떤 작업을 수행했는지 설명해 주세요. 검증하지 않은 부분도 명시해 주세요. 변경 전후 스크린샷이 없는 UI 변경 사항은 검토하기 어렵습니다.

## 부동산 중개인과 협력하기

이 저장소는 AI 에이전트가 편집할 수 있도록 구축되었으며, 관리자들도 그런 방식으로 작업합니다.

1. 에이전트에 [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md)을 전달하세요. 여기에는 프로젝트 규칙, 파일 레이아웃 및 유효성 검사 테이블이 포함되어 있습니다.
2. 리포지토리에 포함된 스킬은 [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills) 아래에 위치합니다: `audio-analysis`(이 매뉴얼의 에이전트 계층), `i18n`, 그리고 `remotion-*` 비디오 스킬입니다. `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` —는 전역적으로 설치됩니다.
3. 훌륭한 에이전트는 프로젝트 고유의 처리 흐름을 따릅니다. 즉, 해당 영역에 대한 로드맵과 설계 노트를 읽고, 해당 도메인을 다루기 **전에** 필요한 스킬을 불러온 다음, 최소한의 변경만 가하고, 변경된 부분에 대한 검증을 수행한 뒤, 그 결과를 보고합니다.
4. 다른 사람의 패치를 검토하듯이, 이 패치가 생성한 결과를 검토하십시오. 전송하는 내용에 대한 책임은 귀하에게 있습니다.

## 수동으로 작업하기

1. 저장소를 포크하고 `main`에서 브랜치를 생성하세요.
2. [000](000_install.md)를 따라 설정하고 빌드하세요. 브라우저 전용 UI 작업의 경우 `npm run dev`만 수행한 다음 `http://localhost:1420/preview.html`을 수행하면 됩니다.
3. 기존 구조와 스타일에 집중적인 변경을 가하십시오. 무분별한 리팩토링은 피하고, 해당 작업에 정당한 사유가 없는 한 새로운 의존성을 추가하지 마십시오.
4. 변경된 범위를 확인한 후, PR을 열어 주세요.

## 협약

이 규칙들은 CI에 의해 적용되며, `AGENTS.md`에서 요약한 내용은 다음과 같습니다:

- **파일 크기를 적정 수준으로 유지하세요.** 소스 파일은 400줄 이하로 유지해야 합니다. [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json)의 예산 한도는 점점 줄어들기만 하므로, 파일 크기를 늘리기보다는 파일을 여러 개로 나누세요.
- **복사된 블록은 허용되지 않습니다.** 두 번째 복사는 헬퍼를 추출하는 것을 의미합니다. 클론 게이트는 래칫과 같습니다: 클론을 수정하고, 동일한 변경 사항 내에서 [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json)의 `threshold` 값을 낮춰야 합니다.
- **하나의 목록, 하나의 장소.** 소유자(열거형, 문서, 타입 등)를 하나 정하고, 나머지 모든 요소가 이를 참조하거나 가져오도록 하세요. 두 요소가 일치해야 할 때는 주석을 달기보다는 테스트를 추가하세요.
- **문자열이 아닌 타입화된 ID입니다.** 경계에서 ID를 한 번 파싱한 후, 내부적으로는 어디서나 열거형을 그대로 사용하십시오. 절대로 병렬 `String`을 추가하지 마십시오.
- **생성된 파일이 생성되었습니다.** `src/bindings/`은 `cargo test` (ts-rs)에서 파생된 것입니다. — 절대로 수동으로 수정하지 말고, 경계 유형이 변경될 때 재생성된 결과를 커밋하십시오.
- **새 텍스트 번역.** 사용자에게 표시되는 모든 문자열은 `i18n` 스킬 뒤에 나열됩니다.

## 개인 최고 기록(PR)을 세우기 전에 해야 할 일

변경 사항을 포함하는 가장 범위가 좁은 명령어를 실행한 다음 중단하십시오. 한 가지 문제점당 하나의 명령어만 실행하십시오 — 동일한 게이트를 다시 실행하지 마십시오.

| 당신은 변했어요 | 실행 |
| --- | --- |
| 프론트엔드 유형 또는 로직 | `npm run typecheck`; 순수 헬퍼도 `npm run test:unit -- src/tests/<suite>.test.ts`을 얻습니다. |
| Rust 논리 | `cargo check`을 `src-tauri/`에 더하고, 확인된 테스트에 `cargo test -p <crate> <filter>`를 더합니다. |
| 경계 유형 (IPC / 프로젝트) | `cargo test` — `src/bindings/`을 재생성합니다; 결과를 커밋합니다 |
| UI, 레이아웃 또는 CSS만 | `npm run dev`, 그다음 `http://localhost:1420/preview.html` |
| 랜딩, 매뉴얼 페이지, 로드맵, 감사의 말 | `npm run check:landing`; `npm run build:landing` |
| E2E에서 관찰 가능한 동작 | `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts` |
| 린트 / 형식 / 중복 / 크기 | 일치하는 `maid:*` 스크립트; 인계하기 전에 `npm run maid`을 한 번 완전히 실행 |

번들 자체가 중요한 경우에만 `npm run build`을 실행하십시오. `dist/`이 누락되면 `cargo check`가 차단됩니다.

## 기여물 라이선스

'Hey Listen'은 [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE)에 따라 공개 도메인으로 헌정되어 배포됩니다. 기여를 함으로써, 귀하는 귀하의 기여물이 동일한 조건 하에 공개 도메인으로 헌정되는 데 동의하는 것으로 간주됩니다.
