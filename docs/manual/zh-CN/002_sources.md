---
slug: 002-sources
locale: zh-CN
sourceCommit: ce35021
status: machine-translated
---

# 002 — 打开、录制或合成音源

**简而言之。** 一个项目仅有一个音源，你所进行的所有测量、滤波或标注操作都属于该音源。在**音源**栏中选择它：可以是文件、实时输入或合成器渲染。新建的音源将替换旧的音源；若存在未保存的工作，应用程序会先征得你的同意。

![“来源”栏，显示已加载的文件以及保存时该文件的存储方式](../assets/002-sources.png)

## 打开文件

1. 打开**来源**——位于活动栏底部的固定标签页，或者在已有来源时，点击时间轴上的**替换来源**按钮。
2. 选择**音频文件**，然后点击文件夹按钮，再选择一段录音。
3. 选择音频的存储位置（如下所示），然后点击**“打开”**。Hey Listen 会对其进行解码，并将其绘制到时间轴上。

该轨道会显示所加载的内容：名称、格式、采样率、声道，以及保存时将如何存储这些信息。打开或录制新的音源会**替换**当前的音源；之前的音源不会被保留。

### 音频的所在之处

| 选择 | 其含义 |
| --- | --- |
| **嵌入式** | 样本已写入项目文件。该项目可独立运行。 |
| **链接** | 该项目指向该音频文件。请将两者放在一起；若位于同一文件夹中，路径将以相对路径形式存储。 |
| **实时链接** | 就像链接的那样，每当文件发生变化时，时间轴都会重新加载——因此，重新导出时无需重新打开任何内容。 |

您的最后一次选择会被记住，并应用于下一个文件。已经嵌入的音源只能通过替换它来转为链接形式，因为内存中的音频无法与磁盘上的文件建立关联。工具栏会明确提示这一点，而不是隐藏该选项。

![存储选择器：新文件变成链接的唯一位置](../assets/002-storage.png)

如果某个关联项目的文件丢失，该项目仍会打开，此时时间轴为空，并会弹出一个对话框，提示**重新定位该文件**。保存无法解析的链接时，系统会提示将仍保存在内存中的音频嵌入项目，而不是生成一个无法重新打开的项目。

## 录制实时输入

选择 **麦克风**、**系统音频**、**应用程序** 或 **麦克风 + 系统**。设置设备（或应用程序）、输入 **增益**，并观察 **电平** 表。然后：

- **从**开始会延迟录制；**在**之后停止会自动结束录制（`0` = 直到您停止）。
- **录制**开始，**暂停**和**继续**分别用于暂停和继续，**停止**结束本次录制。

您捕获的内容将成为源。在捕获运行期间，“源”栏将保持打开状态——其“停止”按钮就位于该栏中。

## 渲染合成器

在 Workbench 中打开 **Synth** 图形并构建补丁。然后，在“来源”中选择 **Synth (graph)**：

- **时长** 用于设置渲染时长（以秒为单位，最多 60 秒）。
- **渲染**会生成源文件，其效果与录制完全一致。
- **实时**渲染会在图编辑完成时就地更新，因此分析窗口、注释和打开的图表都会保持原位。实时渲染的时长上限为 10 秒；若需更长时间，请使用“渲染一次”功能。

![时间轴上已渲染的合成音源](../assets/002-synth.png)

## 高级 — 存储和捕获详细信息

- 对于已链接 ↔ 活动链接，存储切换是即时进行的。若链接缺失，系统会在轨道上及保存时发出提示，绝不会无声无息地发生。
- 如果捕获无法启动，原因会显示在状态栏中；之前的源将保持不变。
- 从操作系统中打开文件（双击或将其拖放到窗口中）将创建一个以该文件为源的**新项目**；而拖放的 `.heyl` 则会作为项目打开。
- 源数据没有快捷方式。替换源数据会启动一个新的撤销历史记录（参见 [保留、撤销和提取数据](009_projects.md)）。

## 通过经纪人

除非另有说明，否则所有这些都是“应用和无头”模式：

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` 报告了已加载源的形状，因此代理可以验证它认为已打开的音频是否就是实际存在的音频。

## 在命令行中

CLI 会渲染一个合成图，并可从以下两种来源之一构建项目：

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

实时捕获需要一个窗口、一个设备和一个人，因此CLI无法进行录制。

下一页：[在时间轴上界定问题](003_timeline.md)
