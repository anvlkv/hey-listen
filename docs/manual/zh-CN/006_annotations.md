---
slug: 006-annotations
locale: zh-CN
sourceCommit: ce35021
status: machine-translated
---

# 006 — 把找到的东西留着

**简而言之。** **注释** 是指您附加在某个时刻或时间段上的备注。它会保留您所看到的內容——包括数值和设置——因此，后续对分析结果的修改不会覆盖您的证据。 音高或旋律分析结果中检测到的音符是**音符片段**，而非注释；这些是分析器的输出结果，而非你所写的笔记。

![选中的注释，绘制在轨道和时间轴上](../assets/006-annotations.png)

## 铭记这一刻

1. 添加一个：在“注释”栏中的 **+**、在时间轴上右键单击并选择 **在此处添加注释**、在时间轴工具栏（播放头处）的 **+**，或者在图表上右键单击并选择相同的命令。
2. 请使用 Markdown 格式编写。**第一行将成为标题**，这样侧边栏的内容就便于浏览了。
3. 按 **保存**（或 `Cmd/Ctrl+Enter`）。记录笔记时，窗口和播放头都不会移动；您只是记录所见内容，而非对其进行修改。
4. 点击注释的标题即可**选中**它。该注释会在侧边栏、时间轴的注释通道以及所有基于时间的图表中被高亮显示，因此该时间点在任何地方都能被找到。

![就地编辑现有注释](../assets/006-editor.png)

每张卡片都包含该注释所关联的内容：工具（或*时间轴*）以及时间或时间段。只需单击一下，即可将包含时间范围的注释作为时间窗口进行分析。

## 高级 — 锁定值、范围和轨迹

- **冻结值。** 图表注释会存储读数及其生成时的设置。即使更改 FFT 或稍后重新运行，该卡仍会保留您的快照；当实时值发生变化时，它会以划线形式显示在冻结值旁边，因此漂移现象会清晰可见，而非悄无声息。
- **范围。**在时间轴的注释栏或图表的栏上拖动以标记一个区间。该区间的边界可拖动；随后，**分析**功能将以此区间作为分析窗口。
- **“分析”**功能可在您决定时将分析窗口移至注释处；浏览轨道时，分析窗口的取景框不会发生变化。
- **“打开图表”** 会将焦点移至生成该注释的工具。
- **“在新窗口中打开”**可在您编辑时将长笔记保留在图表旁边。
- **下一页** / **上一页**，按时间顺序浏览笔记。
- 折叠轨道时，工具栏会记录计数；点击**删除**可一次性在所有位置删除该注释。

| 关键 | 是否 |
| --- | --- |
| `N` | 在播放头处添加注释 |
| `Cmd/Ctrl+Shift+A` | 显示或隐藏“注释”侧边栏 |
| `Cmd/Ctrl+Enter` | 分析所选注释 |
| `E` | 编辑所选注释 |
| `Cmd/Ctrl+Backspace` | 删除所选注释 |

## 通过经纪人

注释是项目中代理应视为**用户**内容的部分，因此应以记录形式书写，而非聊天形式：

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

在桥上，当图表处于打开状态时，一个新的注释会截取该图表的实时快照。在无头模式下，`save_project` 会写入你传递的注释，这就是脚本如何将发现的结果附带到项目中的方式。

`create_annotation`、`update_annotation`、`delete_annotation` 和 `set_selected_annotation` 仅限在应用程序中使用；读取（`list_annotations`、`get_annotation`）和写入整个项目可在无头模式下进行。

## 在命令行中

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` 接受一个注释对象的 JSON 数组（其结构与 `--json` 输出的相同），而 `--to` 会写入一份修改后的副本，而不是就地编辑——这是在脚本中应养成的安全习惯。 注释的冻结值会随其一同保存，因此，在应用中添加的注释仅通过文件即可读取。

下一页：[比较两个项目](007_compare.md)
