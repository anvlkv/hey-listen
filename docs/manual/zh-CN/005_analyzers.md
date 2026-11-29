---
slug: 005-analyzers
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 005 — 测量窗口内容

**In short.** 分析器把分析窗口变成可读、可比较、可质疑的数字。它们都用相同的共享参数测量
同一个窗口，因此两张图表从不会在“信号”是什么上产生分歧。

![示例 31.2 秒窗口的频谱](../assets/005-spectrum.png)

## 按问题选择工具

从你想知道的东西出发，而不是从列表出发。每个工具都在 `list_analyzers` 和 Sidebar 中；
这张表是问题与工具之间最短的路径。

| 问题 | 打开 |
| --- | --- |
| 在哪里变响或变轻？ | *Waveform*、*Levels*、*Frame RMS*（Time domain） |
| 存在哪些频率？ | *Spectrum*、*Spectrogram*（Spectral） |
| 能量如何分布？ | *Mel spectrogram*、*Chromagram*、*MFCC*（Spectral） |
| 有多明亮或多暗淡？ | *Spectral centroid*、*rolloff*、*bandwidth*、*crest*（Spectral） |
| 是有调还是噪声？ | *Spectral flatness*、*harmonic ratio*、*zero-crossing rate*、*tonality* |
| 频谱在哪里变化？ | *Spectral flux*、*Spectral entropy* |
| 音高是多少，何时？ | *Pitch (pYIN / YIN / autocorrelation)*、*Note segments*（Pitch / melody） |
| 多快，击打在哪里？ | *Tempo*、*Onsets*、*Downbeats*（Rhythm / tempo） |
| 绝对响度是多少？ | *Integrated LUFS*、*Loudness range*、*Loudness (momentary)* |
| 听起来有多响？ | *Loudness (sone/phon)*、*Sharpness*、*Roughness*、*Fluctuation strength*、*Masking*（Perception） |
| 电平或音高在晃动吗？ | *AM/FM modulation*（Spectral） |

1. 在活动栏选择区域，或在 Sidebar 中按名称或关键词搜索——“brightness”会找到
   *Spectral centroid*。
2. 点击工具。它成为 Workbench 标签页；再次打开会聚焦该标签页，而不是创建第二个。
3. 先读图表标题下的那一行：它给出峰值、实际使用的设置和帧数。如果这些设置不是你预期的，
   图表回答的就不是你问的问题。
4. 将鼠标悬停在图表上查看某点的值。右键单击可在该处设置窗口起点或终点，或添加标注。

## 阅读结果

每个工具都有 **About** 弹出框：它测量什么、如何阅读，以及它的局限在哪里。在信任一个数字
之前先读它，尤其是感知类工具。

![About 弹出框：工具测量什么以及如何阅读](../assets/005-about.png)

*读数*（积分响度、响度范围）是单个数字。*图表*（频谱、频谱图、音高轨迹、调制）是可以
检查的坐标轴。*表格*，例如检测到的音符片段，把每一行与时间和电平配对。一些图表会为指针
下的点添加下钻卡片。

## Advanced — 两级设置

**共享**（Toolbar → 滑块图标）：**FFT size**、**Hop / overlap**、**Window**、
**Analysis rate**、**Randomized overlap**、**Frequency range**，以及模型参数——音高搜索
频段和校准电平。编辑任一项都会重新运行每个打开的工具，因为它们描述同一个信号。

![共享分析参数，每个打开的工具都会读取](../assets/005-params.png)

**每个工具**（标签页上的 **Params** 按钮）：属于某一项测量的选项，例如以 dB 表示的门限
或 YIN 阈值。它们从不影响另一个工具。

**运行期间。** 慢工具保留其标签页、显示进度，并且可以**取消**。被更新窗口替换的运行会被
丢弃，而不是悄悄完成并画出错误答案。

**感知工具需要校准。** 当 `calibrationDbSpl` 为 0 时，响度、尖锐度、粗糙度、波动强度、
调性和掩蔽都会报告接近零，因为绝对单位需要一个参考。把模型当作参考：它们依据参考信号
校准，而不是你录音的真实声压。

## With an agent

agent 获得同一目录和相同结果，分三个细节层级。从便宜的开始，只有在摘要不够时才升级：

```text
list_analyzers { }                                   # id、区域、结果族
get_analyzer   { id: "pitchYin" }                    # 选项、范围、摘要键
run_analysis   { tool: "pitchYin", summaryOnly: true }        # 一行 + 带标签项
run_analysis   { tool: "noteMetrics" }                        # 紧凑：统计 + 跨度
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` 在不打开标签页的情况下计算；`transient: true` 表示调用的窗口、参数和
  选项不改变项目。
- `channels: [0, 1]` 对每个输出声道运行一次同一工具，这是在一次调用中比较多输出 filter
  各频段的方法。
- `noteMetrics.bounds` 即使在紧凑回复中也给出每个检测到的音符跨度，因此分段不需要完整数组。

## From the command line

一个分析器对一个窗口，或一个工具对多个窗口：

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # id、区域、说明
```

信封与 MCP 返回的相同：有效窗口和设置、规范摘要以及结果。`--format json` 写出自描述形式；
`--format csv` 写出宽矩阵及其来源侧车文件。

Next: [保留你的发现](006_annotations.md)
