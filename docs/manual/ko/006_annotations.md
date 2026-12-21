---
slug: 006-annotations
locale: ko
sourceCommit: 12fc823
status: machine-translated
---

# 006 — 발견한 내용을 그대로 유지하세요

**요약하자면.** **주석**은 특정 순간이나 구간에 첨부된 사용자의 메모입니다. 주석은 사용자가 확인한 내용(숫자와 설정 등)을 그대로 유지하므로, 나중에 분석을 변경하더라도 사용자의 기록이 덮어쓰이지 않습니다. 음높이 또는 멜로디 결과에서 감지된 음표는 **음표 세그먼트**이지 주석이 아닙니다. 이는 분석기가 생성한 결과물일 뿐, 사용자가 작성한 내용이 아닙니다.

![레일과 타임라인에 그려진 선택된 주석](../assets/006-annotations.png)

## 모멘트 표시하기

1. 하나 더 추가: 주석 레일의 **+**, 타임라인 마우스 오른쪽 버튼 클릭 시 나타나는 **여기에 주석 추가**, 타임라인 도구 모음(재생 헤더 위치)의 **+**, 또는 차트에서 마우스 오른쪽 버튼을 클릭했을 때 나타나는 동일한 명령을 사용하세요.
2. 마크다운으로 작성하십시오. **첫 번째 줄이 제목이 되므로**, 내용을 한눈에 파악하기 쉽습니다.
3. **저장**(또는 `Cmd/Ctrl+Enter`)을 누르세요. 노트를 작성해도 창이나 재생 헤드가 이동하지 않습니다. 사용자는 화면을 변경하는 것이 아니라, 보이는 내용을 기록하고 있는 것입니다.
4. 주석 제목을 클릭하여 **선택**하세요. 해당 주석은 레일, 타임라인의 주석 레인, 그리고 모든 시간 기반 차트에서 강조 표시되므로, 특정 순간을 어디서나 쉽게 찾을 수 있습니다.

![기존 주석의 현장 편집](../assets/006-editor.png)

각 카드에는 음표가 연결된 대상, 즉 도구(또는 *타임라인*)와 시간 또는 구간이 표시됩니다. 범위가 지정된 주석은 한 번의 클릭으로 창(window)으로 분석할 수 있습니다.

## 고급 — 고정된 값, 범위 및 트레일

- **고정된 값.** 차트 주석은 측정값과 이를 생성한 설정을 저장합니다. FFT를 변경하거나 나중에 다시 실행하더라도 카드는 스냅샷을 유지합니다. 실시간 값이 다를 경우, 고정된 값 옆에 취소선으로 표시되어 편차가 눈에 띄게 나타나므로, 값의 변화가 감지되지 않고 지나가는 일이 없습니다.
- **범위.** 타임라인의 주석 레인이나 차트의 레인을 가로질러 드래그하여 구간을 지정하세요. 구간의 끝부분은 드래그할 수 있으며, **분석** 기능은 해당 구간을 분석 창으로 사용합니다.
- **분석** 기능은 사용자가 결정할 때 분석 창을 주석 영역으로 이동시킵니다. 레일을 탐색한다고 해서 분석 프레임이 다시 설정되는 일은 없습니다.
- **차트 열기**는 해당 주석이 생성된 도구를 활성화합니다.
- **'별도 창에서 열기'**를 선택하면 편집하는 동안 차트 옆에 긴 메모를 표시해 둡니다.
- **다음** / **이전**을 통해 음표를 시간 순서대로 차례로 살펴보세요.
- 레일을 접으면 툴바에 카운트가 표시되며, **삭제**를 누르면 해당 음표가 모든 곳에서 한 번에 제거됩니다.

| 키 | Does |
| --- | --- |
| `N` | 재생 헤드에 주석을 추가하세요 |
| `Cmd/Ctrl+Shift+A` | 주석 패널 표시 또는 숨기기 |
| `Cmd/Ctrl+Enter` | 선택한 주석 분석하기 |
| `E` | 선택한 주석 편집 |
| `Cmd/Ctrl+Backspace` | 선택한 주석을 삭제하세요 |

## 에이전트를 사용하여

주석은 에이전트가 **사용자의** 것으로 간주해야 하는 프로젝트의 일부이므로, 채팅 형식이 아닌 기록 형식으로 작성됩니다:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

브리지에서는 차트가 열려 있을 때 새로운 주석이 실시간 차트의 스냅샷을 생성합니다. 헤드리스 모드에서 `save_project`은 전달된 주석을 기록하며, 이는 스크립트가 분석 결과를 첨부하여 프로젝트를 종료하는 방식입니다.

`create_annotation`, `update_annotation`, `delete_annotation` 및 `set_selected_annotation`은 앱 전용 기능이며, 전체 프로젝트의 읽기(`list_annotations`, `get_annotation`) 및 쓰기 작업은 헤드리스 환경에서도 수행됩니다.

## 명령줄에서

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add`은 주석 객체의 JSON 배열을 받아들이며(`--json`이 출력하는 형식과 동일), `--to`는 원본을 직접 편집하는 대신 변경된 사본을 작성합니다. 이는 스크립트에서 안전한 습관입니다. 주석의 고정된 값은 주석과 함께 이동하므로, 앱에서 작성된 주석은 파일만으로도 읽을 수 있습니다.

다음: [두 프로젝트 비교](007_compare.md)
