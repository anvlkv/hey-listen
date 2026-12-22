---
slug: 004-graphs
locale: ko
sourceCommit: 028fffc
status: machine-translated
---

# 004 — 사운드 형성하기

**간단히 말해서.** 두 가지 그래프 편집기가 오디오를 변경합니다. **Filter**는 어떤 분석기도 소스를 인식하기 전에 소스를 처리하고, **Synth**는 자체적으로 소스를 생성합니다. 둘 다 동일한 노드로 구성되며 동일한 텍스트 형식을 공유합니다.

![필터 체인: 입력, 톤 쉐이핑, 공간, 리미터](../assets/004-filter.png)

## 체인 구성

1. 액티비티 바에서 **그래프**를 열고 **필터** 또는 **신스**를 선택하세요.
2. 노드 추가: 팔레트에서 노드를 검색한 후 클릭하거나 캔버스로 드래그하세요. 노드를 **와이어 위에** 놓으면 두 노드 사이에 삽입됩니다.
3. 라벨이 지정된 포트에서 다른 포트로 드래그하여 노드를 연결하십시오. 호환되지 않는 포트는 연결되지 않고 거부됩니다.
4. 노드의 카드에서 해당 노드의 매개변수를 조정할 수 있습니다. 컨텍스트 메뉴를 통해 노드를 초기화할 수 있습니다.
5. 그래프가 어긋난 경우 **Layout**을 누르십시오. 캔버스가 결과에 맞게 조정됩니다.

![모든 노드 종류를 검색할 수 있는 팔레트](../assets/004-palette.png)

필터링된 신호를 듣고 측정하려면 타임라인 도구 모음에서 **Filter**를 켜십시오. 이 기능이 적용된 상태에서는 모든 분석기, 미리보기 및 파형이 처리된 신호를 읽습니다. 두 파형을 비교함으로써 그래프가 어떤 작업을 수행했는지 확인할 수 있습니다.

신스의 경우, 그래프는 단지 레시피에 불과합니다: **Sources**를 열고, **Synth (graph)**를 선택한 다음, **Length**를 설정하고 **Render**를 누르세요. [소스 열기, 녹음 또는 합성하기](002_sources.md)를 참조하세요.

## 하위 시스템 중첩

한 그래프는 다른 그래프를 중첩할 수 있습니다. 중첩된 노드에는 썸네일이 표시되며, 이를 별도의 탭에서 열어 편집하면 상위 노드도 실시간으로 업데이트됩니다. 리버브 센드, 드럼 보이스, 공유 톤 스테이지 등 한 체인이 다른 체인 내에 속해야 할 때는, 해당 노드를 모든 패치에 복사하는 대신 서브시스템을 사용하십시오.

![스누프 탭이 포함된 중첩된 하위 시스템](../assets/004-subsystem.png)

## 고급 — 출력, 표 및 DOT

- **여러 출력.** 각 분기를 고유한 `Output` 노드에 연결하세요. 모든 출력은 독립된 채널이며 별도의 레인으로 표시되므로, 하나의 필터가 예를 들어 세 개의 대역을 나란히 보여줄 수 있습니다. 그래프의 `Input` 노드는 각 분기가 읽는 *소스* 채널을 선택합니다.
- **Snoop.** `snoop` 노드를 추가하여 신호를 탭하고, 그래프를 조정하는 동안 신호 레벨을 실시간으로 확인하세요.
- **표.** 표 노드(웨이브테이블, 음표 시퀀스)는 그래프와 함께 행을 포함하며, 별도의 탭에서 편집하거나 가져올 수 있습니다.
- **별도의 창.** 그래프 탭을 마우스 오른쪽 버튼으로 클릭하고 **Pop out to window**를 선택하면 워크벤치 옆에 큰 캔버스를 열어 편집할 수 있습니다. 두 곳 모두에서 표시되는 그래프는 동일합니다.
- **텍스트를 형식으로 사용합니다.** **내보내기**는 DOT 파일을 생성하고, **가져오기**는 이를 다시 읽어옵니다. 동일한 텍스트가 CLI와 에이전트를 구동하므로, 패치는 중첩된 시스템과 그 안의 테이블을 포함하여 앱을 떠나도 변경되지 않은 상태로 돌아올 수 있습니다.

| 키 | 그렇습니까? |
| --- | --- |
| `Cmd/Ctrl+Enter` | 그래프 탭에서 신스를 렌더링하세요 |

실행 취소 및 다시 실행은 프로젝트의 나머지 부분과 함께 그래프 편집에 적용됩니다. [데이터 유지, 실행 취소 및 데이터 추출](009_projects.md)을 참조하십시오.

## 에이전트를 사용하여

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

DOT 문자열은 양방향 모두에서 표준 형식입니다: 그래프를 읽고, 텍스트를 편집하고, 다시 전송합니다. `list_nodes`과 `get_node`은 파서와 편집기가 읽는 동일한 테이블에서 비롯되므로, 에이전트가 인식하는 포트 이름은 앱이 수용하는 포트 이름과 동일합니다.

## 명령줄에서

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter`에서 `analyze` 및 `synth`는 해당 실행에 그래프를 적용하며, `project`에서는 적용/바이패스 상태와 함께 파일에 저장됩니다.

다음: [창에 포함된 내용 측정하기](005_analyzers.md)
