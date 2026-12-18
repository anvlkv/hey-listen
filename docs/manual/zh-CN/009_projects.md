---
slug: 009-projects
locale: zh-CN
sourceCommit: 58098e1
status: machine-translated
---

# 009 — 保留、撤销和导出数据

**简而言之。** 一个项目包含一个窗口、一个源文件、一个工作区，而一个 `.heyl` 文件将这一切保存下来。可以逐步撤销编辑操作；导出时，数据会以保留原始来源信息的形式输出。

![工具栏：项目名称及其未保存标记](../assets/009-project.png)

## 保存并撤销

1. **保存** (`Cmd/Ctrl+S`) 保存项目；**另存为…** (`Shift+Cmd/Ctrl+S`) 保存一份副本。只要存在未保存的工作，工具栏中的名称旁就会显示一个点。
2. **打开项目…** (`Cmd/Ctrl+O`)、**打开最近文件**，或从操作系统中打开文件。**新建项目** (`Cmd/Ctrl+N`) 创建一个空项目；**新建窗口** (`Shift+Cmd/Ctrl+N`) 启动第二个独立的项目。
3. 项目名称旁边的箭头可切换至同一文件夹中的上一个/下一个项目（`Alt+Cmd/Ctrl+←/→`）。
4. **撤销** (`Cmd/Ctrl+Z`) 和 **重做** (`Shift+Cmd/Ctrl+Z`) 可逐步回溯项目的编辑历史。在文本字段内，则应用该字段自身的撤销功能。

一个 `.heyl` 文件包含源文件（及其存储模式）、过滤器和合成图、共享参数和各工具的选项、分析窗口、您的注释、Workbench 标签页，以及任何已保存的比较结果——包括这些比较所需的参考音频。

## 导出数据

**一项分析。** 任何分析器标签页上的 **导出** 弹出窗口，以及其标签页菜单中的相同操作：

![每个标签页的导出菜单](../assets/009-export-menu.png)

- **数据 → JSON…** —— 一个自描述的封装：运行了什么、在哪个窗口、使用了哪些设置。
- **数据 → CSV…** —— 一个宽矩阵，附带元数据副文件（通过复选框进行控制）。
- **图表 → PNG…** —— 图表完全按照绘制时的样式呈现，包括其主题和缩放比例。
- **复制 CSV** —— 将相同的矩阵复制到剪贴板。
- **导出所有已打开的分析…** ——每个已打开的工具生成一个文件，并存入一个文件夹中。

**窗口的音频。** **导出** 活动选项卡将分析窗口保存为文件。

![音频导出轨道](../assets/009-export.png)

选择 **格式**（WAV、FLAC、AIFF）、**深度**（该格式支持的任意深度）和 **声道**（全部、单声道混音或单声道——应用滤波器后，即为图的输出）。 **应用滤波器图**会通过您的滤波器处理导出内容，这与时间轴上的滤波器切换功能无关。导出操作绝不会更改源文件、切换状态或窗口，并且会记住您上次设置的格式和深度。

数据导出功能在没有窗口的情况下也能运行；图表图像和音频则需要应用程序支持。

## 高级功能——版本、链接和双窗口

- **旧文件**可正常打开，并在打开时自动升级；工具栏会显示 `upgraded from vN`，直到您保存文件，此时系统会写入当前版本。
- **缺失的链接**会以空的时间轴打开该项目，并弹出对话框以重新定位文件；保存无法解析的链接时，系统会提示将仍保存在内存中的音频嵌入其中。
- **同时运行的两个项目**完全独立：各自拥有独立的源文件、窗口、标签页和弹出窗口。弹出的工具属于将其弹出的项目。
- **替换源文件**会启动全新的撤销历史记录，因为旧的编辑操作对应的是已不存在的音频。
- 关闭包含未保存内容的项目时，系统会先进行确认。

| 关键 | 是否 |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | 保存 / 另存为 |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | 打开项目 / 新建项目 |
| `Shift+Cmd/Ctrl+N` | 新窗口 |
| `Alt+Cmd/Ctrl+←` / `→` | 文件夹中的上一个/下一个项目 |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | 撤销 / 重做 |

## 使用代理

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

交互式 **保存** 功能会保留已打开的标签页和已保存的对比内容。一个无界面的 `save_project` 会写入您传递的内容：源文件及其存储位置、配置、注释以及待恢复的标签页——没有窗口，就无需写入任何布局。

## 从命令行开始

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

CLI写入的容器与应用程序读取的容器相同，而 `migrate` 会就地升级文件（增量、原子式，且会创建备份，除非使用 `--no-backup`）。因此，一个批处理程序可以构建项目、分析项目，并将其交给用户打开。

接下来：[更改外观、更新、阅读日志](010_appearance_and_log.md)
