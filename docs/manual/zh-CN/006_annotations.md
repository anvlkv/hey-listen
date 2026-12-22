---
slug: 006-annotations
locale: zh-CN
sourceCommit: 028fffc
status: machine-translated
---

# 006 — 保留你发现的内容

**简而言之。** **注释** 是您附加在某个时刻或时间段上的笔记。它会保留您所看到的——数字和设置——因此后续对分析的修改不会改写您的证据。音高或旋律结果中检测到的音符是 **音符片段**，而非注释；这些是分析器的输出结果，而非您的书写内容。

![一个选中的注释，绘制在轨道和时间轴上](../assets/006-annotations.png)

## 标记一个时刻

1. 添加一个：在“注释”栏中的 **+**、时间轴右键菜单中的 **在此处添加注释**、时间轴工具栏（位于播放头处）上的 **+**，或图表右键菜单中的相同命令。
2. 请使用 Markdown 格式编写。**第一行将成为标题**，这样内容仍易于浏览。
3. 点击 **保存**（或 `Cmd/Ctrl+Enter`）。记录音符绝不会移动窗口或播放头；你只是在记录所见内容，而非对其进行修改。
4. 点击注释的标题可将其**选中**。该注释会在侧边栏、时间轴的注释通道以及所有基于时间的图表中被高亮显示，因此同一时刻在任何地方都能被找到。

![就地编辑现有注释](../assets/006-editor.png)

每张卡片都标明了音符所关联的对象：工具（或 *时间轴*）以及时间或时间段。带有时间范围的注释只需单击一下，即可作为时间窗口进行分析。

## 高级——冻结值、范围和轨迹

- **冻结值。** 图表注释会存储读数及其生成的设置。即使更改 FFT 或稍后重新运行，卡片仍会保留您的快照；当实时值发生变化时，它会以划线形式显示在冻结值旁边，因此漂移现象会清晰可见，而非悄无声息。
- **范围。**在时间轴的注释栏或图表的栏中拖动以标记一个区间。其边界可拖动；随后“**分析**”功能将使用该区间作为分析窗口。
- 当你决定执行时，**分析**会将分析窗口移至注释处；浏览时间轴绝不会重新构架分析结果。
- **“打开图表”** 会将工具聚焦于该注释的来源。
- **“在单独窗口中打开”**可在您编辑时在图表旁保留一个长注释。
- 按时间顺序通过**下一** / **上一**步骤浏览音符。
- 折叠轨道时，工具栏会记录计数；**删除**可一次性在所有位置移除该音符。

| 关键 | 是否 |
| --- | --- |
| `N` | 在播放头处添加一个注释 |
| `Cmd/Ctrl+Shift+A` | 显示或隐藏“注释”侧边栏 |
| `Cmd/Ctrl+Enter` | 分析所选注释 |
| `E` | 编辑所选注释 |
| `Cmd/Ctrl+Backspace` | 删除所选注释 |

## 使用代理

注释是项目中代理应视为**用户**所有的一部分，因此应以记录形式书写，而非聊天形式：

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

在桥接部分，当图表处于打开状态时，新的注释会对其进行快照。无头模式下，`save_project` 会写入你传递的注释，这就是脚本如何将分析结果附带在项目中的方式。

`create_annotation`、`update_annotation`、`delete_annotation` 和 `set_selected_annotation` 仅限应用程序使用；读取 (`list_annotations`、`get_annotation`) 和写入整个项目可在无头模式下进行。

## 从命令行

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` 接受一个注释对象的 JSON 数组（与 `--json` 输出的结构相同），而 `--to` 会写入一份修改后的副本，而非就地编辑——这是脚本编写中的一种安全习惯。注释的固定值会随其一同保留，因此，在应用中添加的注释仅通过文件即可被读取。

下一节：[比较两个项目](007_compare.md)
