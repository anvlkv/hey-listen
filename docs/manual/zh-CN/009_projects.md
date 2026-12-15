---
slug: 009-projects
locale: zh-CN
sourceCommit: ce35021
status: machine-translated
---

# 009 — 保留、撤销和导出数据

**简而言之。** 一个项目包含一个窗口、一个源文件和一个工作区，而一个 `.heyl` 文件将这一切都保存下来。撤销操作可以回溯编辑步骤；导出操作会将这些信息以一种仍能追溯来源的形式导出。

![工具栏：项目名称及其“未保存”标记](../assets/009-project.png)

## 保存并后退

1. **保存** (`Cmd/Ctrl+S`) 保存项目；**另存为…** (`Shift+Cmd/Ctrl+S`) 保存一份副本。只要还有未保存的内容，工具栏中的名称后就会显示一个小圆点。
2. **打开项目…** (`Cmd/Ctrl+O`)、**打开最近使用的文件**，或从操作系统中打开文件。 **新建项目** (`Cmd/Ctrl+N`) 将创建一个空白项目；**新建窗口** (`Shift+Cmd/Ctrl+N`) 将启动第二个独立的项目。
3. 项目名称旁边的箭头可跳转至同一文件夹中的上一个/下一个项目（`Alt+Cmd/Ctrl+←/→`）。
4. **撤销** (`Cmd/Ctrl+Z`) 和 **重做** (`Shift+Cmd/Ctrl+Z`) 可逐个步骤浏览项目的编辑记录。在文本字段内，则应用该字段自身的撤销功能。

一个 `.heyl` 文件包含源文件（及其存储模式）、滤波器和合成器图、共享参数和各工具的选项、分析窗口、您的注释、Workbench 选项卡，以及任何已保存的比较——包括这些比较所需的参考音频。

## 提取数据

**一项分析。** 任何分析器选项卡上的 **导出** 弹出窗口，以及其选项卡菜单中的相同操作：

![每个标签页的导出菜单](../assets/009-export-menu.png)

- **数据 → JSON…** —— 一个自描述封装：运行了什么、在哪个窗口、使用了哪些设置。
- **数据 → CSV…** —— 一个宽矩阵，附带元数据副表（通过复选框进行控制）。
- **图表 → PNG…** — 完全按照绘制时的样式生成的图表，包含其主题和缩放比例。
- **复制 CSV** — 将同一矩阵复制到剪贴板。
- **导出所有已打开的分析…** ——每个已打开的工具生成一个文件，并保存到一个文件夹中。

**分析窗口的音频。** **“导出”** 活动选项卡将分析窗口保存为文件。

![音频导出轨道](../assets/009-export.png)

选择**格式**（WAV、FLAC、AIFF）、**位深度**（该格式支持的所有位深度）和**声道**（全部、单声道下混音或单声道——应用滤波器后，即图形的输出）。 **应用滤波器图**会通过您的滤波器对导出内容进行处理，这与时间轴上的滤波器开关无关。导出操作不会更改源文件、开关或窗口，并且会记住您上次使用的格式和位深度。

即使没有窗口，数据导出功能也能正常工作；但图表图像和音频需要通过应用程序才能显示。

## 高级 — 版本、链接和双窗口

- **旧文件**可以正常打开，并在打开时自动升级；工具栏上会显示 `upgraded from vN`，直到您保存文件，此时会写入当前版本。
- **缺失的链接**会以一个空的时间轴和一个用于重新定位文件的对话框开启该项目；保存无法解析的链接时，系统会提示将仍保存在内存中的音频嵌入项目。
- **同时运行的两个项目**是完全独立的：它们各自拥有独立的源文件、窗口、标签页和弹出窗口。一个弹出的工具属于将其弹出的项目。
- **替换源文件**会启动一个新的撤销历史记录，因为旧的编辑内容对应的是已经不存在的音频。
- 关闭包含未保存工作的项目时，系统会先进行确认。

| 关键 | 是否 |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | “保存”/“另存为” |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | 打开项目 / 新建项目 |
| `Shift+Cmd/Ctrl+N` | 新窗口 |
| `Alt+Cmd/Ctrl+←` / `→` | 文件夹中的上一个/下一个项目 |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | 撤销/重做 |

## 通过经纪人

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

交互式 **保存** 会保留已打开的标签页和已保存的比较结果。无头 `save_project` 会写入你传递的内容：源文件及其存储位置、配置、注释以及待恢复的标签页——没有窗口时，无需写入任何布局。

## 在命令行中

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

CLI 写入的正是应用程序读取的那个容器，而 `migrate` 会就地升级文件（增量、原子式，并会进行备份，除非 `--no-backup`）。因此，一个批处理程序可以构建项目、分析它们，然后将它们交给用户打开。

下一步：[更改外观、更新、查看日志](010_appearance_and_log.md)
