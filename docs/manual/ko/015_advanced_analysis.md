---
slug: 015-advanced-analysis
locale: ko
sourceCommit: 028fffc
status: machine-translated
---

# 015 — 고급 분석: 대역 분할 및 울음소리 그래프 작성

**요약하자면.** 다른 녹음 자료를 사용한 두 번째 사례: **다중 출력 필터**가 잡음이 섞인 새 소리 녹음 자료를 세 개의 출력 채널로 세 개의 대역으로 분할하고, **분석 그래프**가 분석기 및 라이 변환을 해당 대역에 할당한 후, 스펙트럼, 피크 주파수 및 피치 트랙을 명명된 결과로 표시합니다.

## 사례

녹음 파일은 22.05 kHz의 25.2초 분량 모노 오디오입니다(잡음이 섞인 들판에서 녹음된 새 울음소리). 질문은 다음과 같이 구체적입니다:

- 어떤 대역에 울음소리가 포함되어 있나요?
- 가장 큰 소리의 울음소리 중에서, 울음소리의 피크 주파수는 얼마입니까?
- 이 울음소리의 피치는 얼마이며, 트래커가 아무 소리도 감지하지 못하는 부분은 어디인가?

타임라인에서 **10.0 → 16.0초** 구간을 지정하세요: 이 구간에서 울음소리가 가장 선명합니다. 아래의 모든 측정값은 해당 창에서만 적용됩니다. 창 표시 옆의 연필 아이콘을 클릭하여 시작, 종료 및 지속 시간을 함께 설정하세요.

## 1. 녹음 데이터를 대역으로 분할하기

**그래프 → 필터 그래프**를 엽니다. 필터 그래프는 하나의 입력이 **여러 개의 `output` 노드**로 라우팅되는 구조이며, 각 노드는 별도의 채널에 속합니다:

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

세 가지 출력은 **대역**입니다: 채널 0은 800 Hz 미만의 저주파 대역, 채널 1은 울음소리 대역(2.5–8 kHz), 채널 2는 9 kHz 이상의 고주파 대역입니다. 폴더 버튼을 사용하여 `.dot` 파일에서 그래프를 가져오거나, 수동으로 포트를 연결하세요. 포트는 유형이 지정되어 있으며 호환되지 않는 연결은 허용되지 않습니다. 그래프 편집기 및 노드 카탈로그에 대해서는 [사운드 형성](004_graphs.md)을 참조하십시오.

타임라인 도구 모음에서 **필터 켜기**를 선택하여 모든 분석기, 미리보기 및 파형이 그래프의 출력을 읽도록 하십시오. 그래프가 하나 이상의 출력을 선언하므로 필터 탭에는 **출력** 선택기가 제공되며, 이를 통해 공유 분석 `channel`을 설정합니다:

| 출력 | 대역 | 스펙트럼이 보여주는 것 |
| --- | --- | --- |
| 출력 1 (채널 0) | 800 Hz 미만의 저주파 진동 | 86 Hz 부근의 낮은 피크, 약 32 dB 낮음 |
| 출력 2 (채널 1) | 주파수 대역, 2.5–8 kHz | 새의 울음소리 — 5.37 kHz 부근의 피크 |
| 출력 3 (채널 2) | air, 9 kHz 이상 | 거의 없음 |

출력을 선택하여 한 번에 하나의 대역씩 분석할 수 있습니다. 소스, 윈도우 또는 그래프를 변경하지 않고도 동일한 ‘스펙트럼(Spectrum)’ 탭이 다른 채널에서 다시 실행됩니다. 이것이 바로 다중 출력 필터의 핵심입니다. 추측에 의존해야 하는 혼합이 아니라, 측정 가능한 분리를 가능하게 합니다.

## 2. 하나의 그래프로 울음소리 대역을 구성하기

**그래프 → 분석 그래프**를 엽니다. 저장된 그래프는 입력된 데이터 흐름과 동일한 단계를 거칩니다([분석기, 코드 및 차트 구성](014_analysis-graphs.md)):

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

`rhai` 노드의 스크립트는 코드 팔레트의 *피크 주파수* 예제입니다(`fn main(spec)`이 `freqs`와 `magDb` 위에 위치함; 전체 스크립트는 노드의 코드 탭에 있습니다).

- **분석기 노드는 자체 채널을 지정합니다.** `spectrum`과 `pitchYin` 모두 `channel: 1`(울음 대역)를 포함하므로, 그래프는 필터 탭에 표시되는 출력 채널에 구애받지 않습니다. 노드의 공유 매개변수는 해당 노드에 한해 프로젝트의 매개변수를 재정의합니다.
- **셰이핑(Shaping)은 노드 매개변수입니다.** `spectrum`은 `includeData: true`(그리고 `maxPoints`는 'thin'으로 설정)을 설정합니다. 이는 Rhai 노드가 `magDb` 및 `freqs` 배열을 읽기 때문이며, `pitchYin`는 차트 싱크에 직접 데이터를 공급하므로 싱크는 셰이핑 설정과 관계없이 전체 결과를 수신합니다.
- **Rhai는 연결 계층입니다.** 이 스크립트는 가장 강한 빈의 주파수를 타입화된 `scalar`으로 반환하며, `print` 출력은 코드 탭의 **콘솔**과 노드 카드에 표시됩니다. 정확한 계약 내용은 `rhai` 스킬(`skills/rhai/SKILL.md`)에 있습니다.
- **싱크는 이름이 지정된 결과입니다.** 싱크의 제목을 더블클릭하여 이름을 지정할 수 있으며, 이 이름은 그래프 사이드바의 **결과** 항목과 차트 제목으로 사용됩니다. 그래프를 실행해도 차트가 열리지 않으므로, 사이드바에서 결과를 열거나 노드의 **차트 열기**를 사용하여 차트를 열어야 합니다.

그래프 툴바(또는 Rhai 코드 탭 — 둘 다 전체 그래프를 실행합니다)에서 **실행**을 누르십시오. 세 가지 측정값은 하나의 윈도우를 한 번 통과한 결과입니다:

| 결과 | 10.0–16.0초를 초과하는 값 | 신뢰할 수 있는 이유 |
| --- | --- | --- |
| *피크 호출 (Hz)* | 5372.53 | Rhai에 의해 판독된 울음 대역 스펙트럼 중 가장 강한 빈 |
| *대역 스펙트럼 호출* | 피크 −32.07 dBFS | 스펙트럼 싱크에 의해 그려진 채널 1의 전체 스펙트럼 |
| *대역 피치* | 중앙값 889.31 Hz, 유성음 비율 42.75 % | YIN은 유성음 호출에 대해서만 기본 주파수를 보고합니다. |

피치 트랙의 공백도 정답의 일부입니다: 다성음이나 잡음이 섞인 소스의 경우, 유성음 비율이 100%보다 훨씬 낮은 것도 오류가 아닌 정확한 판독 결과입니다. 수치를 신뢰하기 전에 윈도우와 채널을 확인하십시오 — 그래프에는 두 가지가 모두 표시되어 있습니다.

## 고급 — 주의할 점

- **채널 규칙.** 필터 탭의 **출력**은 공유되는 `channel`을 설정하며, 분석기 노드 고유의 `channel`은 해당 노드에 대해 이를 재정의합니다. 채널을 고정시킨 그래프는 필터 탭의 출력이 변경되어도 동일한 결과를 반환하며, 이것이 바로 채널을 고정해야 하는 이유입니다.
- **`includeData`은 싱크가 아닌 Rhai용입니다.** 분석기에 직접 연결된 차트 싱크는 항상 전체 결과를 수신하는 반면, Rhai 노드는 `includeData`이 켜져 있지 않은 한 압축된 미리보기(통계 정보, 배열 없음)만 확인합니다.
- **하나의 필터, 세 가지 보기.** 필터 그래프는 미리보기 및 모든 분석기보다 상류에서 실행되며, 타임라인 레인은 출력 채널당 하나의 레인을 표시하므로 그래프가 생성하는 대역을 확인할 수 있습니다.
- **저장하세요.** 필터 그래프와 분석 그래프는 모두 `.heyl` 파일에 창, 매개변수 및 주석과 함께 저장됩니다. 프로젝트를 다시 열면 작업이 중단된 지점부터 이어집니다.

## 마크가 제작한 이 영화는

| Mark | 목차 |
| --- | --- |
| 0:06 | 녹음, 소스 레일, 10–16초 창 |
| 0:18 | 시작 / 종료 / 지속 시간 입력 |
| 0:27 | 3대역 필터 그래프: 입력 1개, 출력 3개 |
| 0:38 | 필터를 켜고, 출력 2(울음 대역)를 선택하세요. |
| 0:49 | 호출 대역 스펙트럼은 5.4 kHz 부근에서 피크를 보입니다. |
| 0:59 | 출력 1 — 쿵쿵거리는 소리 — 동일한 스펙트럼 탭에서 |
| 1:09 | 호출 대역 분석 그래프: 채널에 고정된 분석기, Rhai, 싱크 |
| 1:21 | Rhai 코드 탭: magDb와 freqs 입력, peakHz 출력 |
| 1:33 | 전체 그래프를 실행하면 사이드바에 세 개의 명명된 결과가 표시됩니다. |
| 1:43 | 울음소리 피크 측정값: 5372.5 Hz |
| 1:51 | 호출 대역 스펙트럼 차트 |
| 2:01 | 호출 대역의 피치 트랙, 간격 등 모든 내용 |

## 에이전트를 사용하여

동일한 사례, 한 번의 호출당 한 동작:

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph`은 설치 시 종류, 매개변수, 포트 및 에지 유형을 검증하므로, 계산이 시작되기 전에 유효하지 않은 그래프는 거부됩니다. `run_analysis_graph`은 각 노드의 요약과 각 싱크의 값을 반환합니다. 전체 내용은 에이전트 참조 문서인 [분석 그래프](audio-analysis/analysis-graphs.md) 및 [필터 및 신디사이저 그래프](audio-analysis/graphs.md)에서 확인할 수 있습니다.

## 명령줄에서

배치 CLI는 헤드리스 모드에서 동일한 처리를 수행합니다:

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0`은 쿵쿵거리는 소리이고 `channel=1`은 울음 대역입니다. 출력 채널은 필터 그래프의 `output` 노드이며, 이는 앱이 이를 읽는 방식과 정확히 일치합니다.

## 적용 대상

이 사례에서는 [사운드 형성](004_graphs.md)과 [분석기, 코드 및 차트 작성](014_analysis-graphs.md)을 실제 녹음 자료에 적용하며, [끝부터 끝까지 한 번의 분석 수행](012_tutorial.md)은 동일한 워크벤치를 처음 통과하는 과정입니다.

[매뉴얼 목차](README.md)로 돌아가기
