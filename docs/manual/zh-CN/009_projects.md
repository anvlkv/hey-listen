---
slug: 009-projects
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 009 — 保存、撤销并导出数据

**In short.** 一个项目是一个窗口、一个音源、一个工作区，而 `.heyl` 文件保留这一切。撤销
在编辑中后退；导出以仍然说明来源的形式把证据取走。

![Toolbar：项目名称及其未保存标记](../assets/009-project.png)

## 保存并后退

1. **Save**（`Cmd/Ctrl+S`）写出项目；**Save As…**（`Shift+Cmd/Ctrl+S`）写出一份副本。有
   未保存工作时，Toolbar 中的名称带有圆点。
2. **Open Project…**（`Cmd/Ctrl+O`）、**Open Recent**，或从操作系统打开文件。**New
   Project**（`Cmd/Ctrl+N`）从空白开始；**New Window**（`Shift+Cmd/Ctrl+N`）启动第二个独立
   项目。
3. 项目名称旁的箭头跳到同一文件夹中的上一个/下一个项目（`Alt+Cmd/Ctrl+←/→`）。
4. **Undo**（`Cmd/Ctrl+Z`）和 **Redo**（`Shift+Cmd/Ctrl+Z`）在项目编辑中前进后退。在文本
   字段内，则应用该字段自己的撤销。

`.heyl` 文件携带音源（及其存储模式）、filter 和 synth 图、共享参数与每个工具的选项、分析
窗口、你的标注、Workbench 标签页，以及任何已保存的比较——包括这些比较所需的参考音频。

## 导出数据

**单项分析。** 任何分析器标签页上的 **Export** 弹出框，以及其标签页菜单中的相同操作：

![每个标签页的导出菜单](../assets/009-export-menu.png)

- **Data → JSON…** ——自描述信封：运行了什么、在哪个窗口、用哪些设置。
- **Data → CSV…** ——宽矩阵，附带元数据侧车文件（由复选框控制）。
- **Chart → PNG…** ——图表完全按绘制的样子，包含其主题与缩放。
- **Copy CSV** ——把同一矩阵复制到剪贴板。
- **Export all open analyses…** ——每个打开的工具一个文件，写入一个文件夹。

**窗口的音频。** **Export** 活动标签页把分析窗口写为文件。

![音频导出栏](../assets/009-export.png)

选择 **Format**（WAV、FLAC、AIFF）、**Depth**（该格式支持的每个深度）和 **Channels**
（全部、单声道下混或某个声道——应用 filter 时则为图的输出）。**Apply the filter graph**
通过你的 filter 处理导出，独立于 Timeline 的 filter 开关。导出从不改变音源、开关或窗口，
并记住你上次的格式和深度。

数据导出在没有窗口时也能工作；图表图像和音频需要应用。

## Advanced — 版本、链接与两个窗口

- **较旧的文件**正常打开并在打开时升级；Toolbar 显示 `upgraded from vN`，直到你保存，
  保存会写入当前版本。
- **缺失的链接**会以空 Timeline 和重新定位文件的对话框打开项目；保存无法解析的链接时会
  提议把内存中仍有的音频嵌入。
- **两个项目同时**完全独立：各自的音源、窗口、标签页和弹出窗口。弹出的工具属于把它弹出的
  项目。
- **替换音源**开始新的撤销历史，因为旧编辑属于已不存在的音频。
- 关闭有未保存工作的项目会先询问。

| 按键 | 作用 |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Save / Save As |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Open Project / New Project |
| `Shift+Cmd/Ctrl+N` | New Window |
| `Alt+Cmd/Ctrl+←` / `→` | 文件夹中的上一个 / 下一个项目 |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | 撤销 / 重做 |

## With an agent

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # 无头模式接受列表
export_chart    { tool: "spectrum", path }                  # 仅应用：需要画布
```

交互式 **Save** 保留打开的标签页和已保存的比较。无头模式的 `save_project` 写出你传入的
内容：音源及其存储、设置、标注和要恢复的标签页——没有窗口就没有可写的布局。

## From the command line

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # 就地升级一个文件（保留 .bak）
```

CLI 写出应用读取的同一容器，`migrate` 就地升级文件（增量、原子，除非 `--no-backup` 否则
带备份）。因此批处理可以构建项目、分析它们，并交给一个人打开。

Next: [更改外观、更新、查看日志](010_appearance_and_log.md)
