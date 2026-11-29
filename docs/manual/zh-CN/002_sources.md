---
slug: 002-sources
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 002 — 打开、录制或合成音源

**In short.** 一个项目恰好有一个音源，你测量、过滤或标注的一切都属于它。在 **Sources**
栏中选择：文件、实时输入或 synth 渲染。新音源会替换旧音源；若有未保存的工作，应用会先询问。

![Sources 栏，显示已加载的文件以及保存时的存储方式](../assets/002-sources.png)

## 打开文件

1. 打开 **Sources**——活动栏底部固定的标签页，或音源已存在时 Timeline 上的
   **Replace source** 按钮。
2. 选择 **Audio file**，点击文件夹按钮，选择一段录音。
3. 选择音频应存放的位置（见下），然后点击 **Open**。Hey Listen 会解码并把它画到 Timeline 上。

该栏显示已加载内容：名称、格式、采样率、声道，以及保存时如何存储。打开或录制新音源会
**替换**当前音源；旧音源不会被保留。

### 音频存放的位置

| 选择 | 含义 |
| --- | --- |
| **Embedded** | 采样写入项目文件。项目可单独携带。 |
| **Linked** | 项目指向音频文件。请将两者放在一起；在同一文件夹中路径以相对形式保存。 |
| **Live link** | 类似 linked，每当文件变化时 Timeline 会重新加载——重新导出的结果无需重新打开即可生效。 |

上一次的选择会为下一个文件记住。已嵌入的音源只能通过替换变为链接，因为内存中的音频无法
为磁盘上的文件担保。该栏会说明这一点，而不是隐藏选项。

![存储选择器：新文件变成链接的唯一位置](../assets/002-storage.png)

文件丢失的链接项目仍能打开，Timeline 为空，并弹出对话框重新**定位文件**。保存无法解析的
链接时会提议把内存中仍有的音频嵌入，而不是写一个无法重新打开的项目。

## 录制实时输入

选择 **Microphone**、**System audio**、**Application** 或 **Mic + system**。设置设备
（或应用）、输入 **Gain**，并观察 **Level** 表。然后：

- **Start in** 延迟录制；**Stop after** 自动结束（`0` = 直到你停止）。
- **Record** 开始，**Pause** 和 **Resume** 暂停与继续，**Stop** 结束本次录音。

录到的内容成为音源。录制进行时，Sources 栏保持打开——它的 Stop 在那里。

## 渲染 synth

在 Workbench 中打开 **Synth** 图并搭建 patch。然后在 Sources 中选择 **Synth (graph)**：

- **Length** 设置渲染多少秒（最多 60）。
- **Render** 创建音源，与录制完全一样。
- **Live** 在图编辑稳定时就地重新渲染，使分析窗口、标注和打开的图表保持位置。实时渲染
  上限为 10 秒；更长的请使用一次 Render。

![Timeline 上已渲染的 synth 音源](../assets/002-synth.png)

## Advanced — 存储与捕获细节

- 在 linked ↔ live link 之间切换存储会立即生效。缺失的链接会在栏中和保存时报告，绝不静默。
- 启动失败的捕获会在栏中显示原因；旧音源保持不变。
- 从操作系统打开文件（双击或拖到窗口上）会以该文件为音源启动**新项目**；拖入的 `.heyl`
  则作为项目打开。
- 没有音源快捷键。替换音源会开始新的撤销历史（见
  [保存、撤销并导出数据](009_projects.md)）。

## With an agent

除非另有说明，以下均在应用和无头模式下可用：

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # 仅应用：填充 synth 编辑器
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # 清空 Timeline
```

`get_state` 报告已加载音源的形态，因此 agent 可以核对它以为打开了的音频是否确实是那里的音频。

## From the command line

CLI 渲染 synth 图，并能从任意一种音源构建项目：

```sh
# 渲染一个 DOT synth 图 8 秒并分析结果
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# 从音频文件构建 .heyl，链接（而非嵌入）音频
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …或从 synth 图构建
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

实时捕获需要窗口、设备和一个人，因此 CLI 不录制。

Next: [在 Timeline 上界定问题](003_timeline.md)
