---
slug: 002-sources
locale: zh-CN
sourceCommit: 58098e1
status: machine-translated
---

# 002 — 打开、录制或合成一个音源

**简而言之。** 一个项目仅有一个源，你所测量、过滤或标注的一切都属于该源。在 **源** 栏中选择它：可以是文件、实时输入或合成器渲染。新源将替换旧源；若存在未保存的工作，应用程序会先征得你的同意。

![“源”栏，显示已加载的文件以及保存时将其存储的方式](../assets/002-sources.png)

## 打开文件

1. 打开**来源**——即活动栏底部的固定标签页，或者在已有来源时，点击时间轴上的**替换来源**按钮。
2. 选择**音频文件**，然后点击文件夹按钮，并选择一个录音文件。
3. 选择音频的存放位置（下方），然后点击**打开**。Hey Listen 会对其进行解码并绘制到时间轴上。

该栏会显示已加载的内容：名称、格式、采样率、声道，以及保存时将如何存储该源。打开或录制新源会**替换**当前源；之前的源不会被保留。

### 音频的存储位置

| 选择 | 其含义 |
| --- | --- |
| **嵌入** | 采样数据将写入项目文件中。该项目可独立运行。 |
| **链接** | 该项目指向音频文件。请将二者放在一起；若位于同一文件夹中，路径将以相对路径形式存储。 |
| **实时链接** | 如同链接功能一样，每当文件发生变化时，时间轴都会自动刷新——因此重新导出时无需重新打开任何内容。 |

您的最后一次选择会被记住，以便应用于下一个文件。已嵌入的音源只能通过替换操作转为链接形式，因为内存中的音频无法与磁盘上的文件建立关联。侧边栏会明确提示这一点，而非隐藏该选项。

![存储选择器：新文件转化为链接的唯一位置](../assets/002-storage.png)

如果链接的项目文件已丢失，项目仍可打开，此时时间轴为空，并会弹出对话框提示**重新定位文件**。保存无法解析的链接时，系统会建议将仍保存在内存中的音频嵌入其中，而不是生成一个无法重新打开的项目。

## 录制实时输入

选择 **麦克风**、**系统音频**、**应用程序** 或 **麦克风 + 系统**。设置设备（或应用程序）、输入 **增益**，并观察 **电平** 表。然后：

- **Start in** 会延迟录音开始；**Stop after** 会自动结束录音（`0` = 直到您停止）。
- **录制**开始，**暂停**和**继续**用于暂停和恢复，**停止**结束本次录音。

您捕获的内容将成为源。在捕获运行期间，“源”栏将保持打开状态——其“停止”按钮位于该栏中。

## 渲染合成器

在 Workbench 中打开 **Synth** 图形并构建补丁。然后，在“源”中选择 **Synth (graph)**：

- **时长** 用于设置渲染时长（以秒为单位，最多 60 秒）。
- **渲染**会生成该音源，其效果与录音完全一致。
- **实时**渲染会在图表编辑完成时就地更新，因此分析窗口、注释和打开的图表会保持原位。实时渲染时长上限为 10 秒；若需更长时间，请使用“渲染一次”功能。

![时间轴上渲染后的合成器音源](../assets/002-synth.png)

## 高级 — 存储与捕获详情

- 对于已链接 ↔ 实时链接，存储切换是即时生效的。若链接缺失，系统会在侧边栏和保存时发出提示，绝不会无声无息地忽略。
- 若捕获未能启动，原因将在侧边栏中显示；之前的源将保持不变。
- 从操作系统中打开文件（双击或将其拖拽到窗口中）将创建一个以该文件为源的**新项目**；而拖拽的 `.heyl` 则会直接作为项目打开。
- 不存在源快捷方式。替换源会启动新的撤销历史记录（参见 [保留、撤销和导出数据](009_projects.md)）。

## 使用代理

除非另有说明，否则所有这些操作均需在应用程序内且不使用图形界面：

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` 报告了已加载音源的结构，因此代理可以验证其认为已打开的音频是否与实际存在的音频一致。

## 从命令行

CLI 会渲染一个合成图，并可从以下任一类型的源构建项目：

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

实时捕获需要窗口、设备和操作者，因此CLI无法进行录制。

下一步：[在时间轴上界定问题](003_timeline.md)
