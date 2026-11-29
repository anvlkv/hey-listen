---
slug: 003-timeline
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 003 — 在 Timeline 上界定问题

**In short.** Timeline 承载整段录音。**分析窗口**是每个分析器测量的那部分，因此这里让模糊的
问题（“它在哪里变化？”）变成具体的问题（“52.0 到 83.2 秒之间发生了什么？”）。

![Timeline 及其窗口与声道栏](../assets/003-timeline.png)

## 设置分析窗口

1. 像选择文本一样在波形上拖动，选择新的分析窗口。
2. 拖动任一边缘进行调整。
3. 或输入精确数字：读数旁的铅笔按钮打开 *Start*、*End* 和 *Duration*。旁边的箭头在最近的
   窗口间前后切换。
4. 重新运行已打开的内容——移动窗口会在新区域上重新运行每个打开的分析器。图表会重新适配，
   而不是显示过期视图。
5. **Zoom to the window** 框住选择；**Fit the whole source** 显示全部。

![用于已知窗口的数值窗口字段](../assets/003-window.png)

后两个是不同的工具：一个改变你*看到*的，另一个改变你*测量*的。波形上方的读数始终同时
标明窗口和音源时长，因此两者不会混淆。

## 阅读各轨道

在多声道音频上，每个声道有自己的轨道，并有一条轨道栏用于选择你试听和分析的轨道，以及
单声道下混。所选轨道会突出显示。

filter 图可以产生多个输出声道（每个 `Output` 节点一个）。应用 filter 时，源轨道保留为
背景，每个输出以滤波颜色绘制在其上，每个输出一行——轨道栏中显示 `Output 1`、`Output 2`、
…。每条分支都可见、可分析，并可并排播放。图读取哪个*源*声道由图自身决定，由其 `Input`
节点的 `Ch` 设置（`-1` 下混）。

## Advanced — 菜单、吸附与缩放

右键单击波形可执行快捷操作：*Set window start here*、*Set window end here*、
*Add an annotation here*、*Window: whole source*、*Zoom to window*、*Fit all*，以及
*Snap to grid and markers*。

![Timeline 的右键菜单](../assets/003-menu.png)

**吸附**默认关闭。当手柄应落在标尺网格或标记上而不是指针下时打开它；当你想要拖到的精确帧
时关闭它。

**缩放与滚动。** 在波形上滚动进行缩放，使用底部条在放大时平移。缩放与分析窗口彼此独立——
缩放绝不重新运行工具。

| 按键 | 作用 |
| --- | --- |
| `←` / `→` | 移动播放头（可见范围的 1%）；`Shift` 为十步 |
| `Alt+←` / `Alt+→` | 将播放头移动一个采样帧 |
| `Home` / `End` | 播放头到音源开头 / 结尾 |
| `[` / `]` | 在播放头处设置窗口起点 / 终点 |
| `PageUp` / `PageDown` | 上一个 / 下一个分析窗口 |
| `Z` | 将视图缩放到分析窗口 |
| `0` | 适配整个音源 |
| `=` / `-` | 放大 / 缩小 |

Timeline 会播报键盘移动做了什么——时间和窗口——因此你无需盯着数字也能框定窗口。播放和循环
按键见 [倾听并用键盘操作](008_preview.md)。

## With an agent

窗口是每次调用的参数，因此 agent 会明确界定问题：

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # 可见的内容，而非测量的内容
```

`run_analysis` 也接受一次调用的 `start`/`end`。默认会写回项目（因此屏幕上的窗口随之变化）；
传入 `transient: true` 可在不改变项目窗口的情况下测量某区域。`get_state.window` 报告当前窗口。

## From the command line

窗口是 CLI 的工作单位。一个跨度，或一组跨度：

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

窗口文件每行一个 `start,end[,tool,tool…]`，并可用 `#` 注释，因此批处理可一次测量每个候选
跨度。`compare` 对每一侧有同样的思路（`--a-start`、`--b-start`、…）外加 `--overlap`，
它按绝对时间的交集裁剪两侧。

Next: [塑造声音](004_graphs.md)
