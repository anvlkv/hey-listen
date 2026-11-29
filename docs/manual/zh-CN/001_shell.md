---
slug: 001-shell
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 001 — 熟悉窗口

**In short.** 一段录音，一个屏幕。各区域位置固定，你学一次就能直接去需要的部分。只有
Workbench 是分标签页的。

![整个窗口，打开了所框定窗口的频谱图](../assets/001-shell.png)

## 逐区域阅读窗口

1. **Toolbar**（顶部）。项目名称及其上一/下一箭头、共享分析参数、预览输出（增益、电平、
   设备）、Appearance、MCP，以及 Annotations 开关。
2. **Activity bar**（最左）。每个分析器区域一个标签页——*Time domain*、*Spectral*、
   *Pitch / melody*、*Rhythm / tempo*、*Loudness*、*Perception*——然后是 *Graphs*。
   **Sources** 与 **Export** 固定在底部。
3. **Sidebar**。所选活动的内容：可搜索的工具条目、图编辑器、音源控件或音频导出。
4. **Workbench**（中央）。最大的区域。分析器和图编辑器只在这里以标签页打开。
5. **Annotations**（右侧）。本项目携带的笔记。可从 Toolbar 折叠。
6. **Timeline**（底部）。波形、分析窗口与走带。它从一开始就挂载，并在音源到来前显示占位。

选择已经显示的活动栏标签页会**折叠** Sidebar，把宽度让给 Workbench。Sources 和 Export 是
Sidebar 视图，而不是独立区域：它们占据分析器列表的位置。

如果只记住一件事：Timeline 上的**分析窗口**决定每个打开的工具测量什么。
[在 Timeline 上界定问题](003_timeline.md)讲的就是选择它。

## Advanced — 布局与按键

- 拖动分隔条调整大小。每个区域都有最小值，因此 Timeline 不能被整个拖走。
- 从标签条重新打开、重排、拆分、合并或弹出标签页。弹出的分析器仍是同一项目的同一视图。
- Workbench 右上角的 **Tabs (n)** 列出所有标签页并可搜索，比寻找被截断的标题更方便。
- 右键单击标签页可执行操作：*Compare with…*、*Pop out to window*、各类导出，以及
  *Close tab*。
- 活动标签页上的小圆点表示当前搜索在你没有查看的区域中有匹配。

| 按键 | 作用 |
| --- | --- |
| `F6` / `Shift+F6` | 将焦点移到下一个 / 上一个区域 |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | 下一个 / 上一个 Workbench 标签页 |
| `Cmd/Ctrl+1` … `9` | 激活该 Workbench 标签页 |
| `Cmd/Ctrl+K` | 命令面板：运行任意命令或打开任意工具 |
| `?` | 键盘快捷键，包括原生菜单的固定按键 |
| `Cmd/Ctrl+Shift+F` | 聚焦 Sidebar 的搜索框 |

## With an agent

agent 看到的是同一个项目，而不是副本。`get_state` 报告音源、分析窗口、共享参数、打开的
工具以及项目的名称和路径，因此它可以在做任何更改前先定位。

`open_tool` 打开或聚焦标签页。在桥接模式下它还能**拆分** Workbench，让多个结果并排而非
堆叠：

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` 关闭一个；`list_projects` 与 `open_project_window` 可跨窗口工作。

## From the command line

无头模式下没有窗口，也就没有布局可驱动。用 CLI 查找名称并脚本化文件操作：

```sh
hey-listen-cli analyzers          # 每个分析器的 id、区域和一行说明
hey-listen-cli nodes              # DOT 图可用的每种 filter/synth 节点类型
hey-listen-cli project --help     # 构建 .heyl（包括它恢复哪些标签页）
```

用 `--open-tool` 构建的项目会在应用打开文件时恢复这些标签页，这是脚本最接近设置 Workbench
的方式。

Next: [打开、录制或合成音源](002_sources.md)
