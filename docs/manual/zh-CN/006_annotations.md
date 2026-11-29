---
slug: 006-annotations
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 006 — 保留你的发现

**In short.** **标注**是你附在某一刻或某个跨度上的笔记。它保留你所看到的东西——数字和设置
——因此之后对分析的更改不会重写你的证据。音高或旋律结果中检测到的音符是**音符片段**，
不是标注；它们是分析器的输出，不是你的书写。

![被选中的标注，显示在栏中和 Timeline 上](../assets/006-annotations.png)

## 标记一个时刻

1. 添加一个：Annotations 栏中的 **+**、Timeline 右键菜单的 **Add an annotation here**、
   Timeline 工具栏上的 **+**（在播放头处），或图表右键菜单中的同一命令。
2. 用 Markdown 书写。**第一行成为标题**，因此栏保持便于浏览。
3. 点击 **Save**（或 `Cmd/Ctrl+Enter`）。书写笔记从不移动窗口或播放头；你是在记录看到的
   东西，而不是改变它。
4. 点击标注标题来**选中**它。它会在栏中、Timeline 的标注轨道上以及每个基于时间的图表上
   高亮，因此一个时刻到处都能找到。

![就地编辑现有标注](../assets/006-editor.png)

每张卡片携带笔记所附的内容：工具（或 *Timeline*）以及时间或跨度。带范围的标注可以一键作为
窗口进行分析。

## Advanced — 冻结值、范围与轨迹

- **冻结值。** 图表标注存储读数与产生它的设置。更改 FFT 或稍后重跑，卡片仍保留你的快照；
  当实时值不同时，它会在冻结值旁以删除线显示，让漂移可见而不是静默。
- **范围。** 在 Timeline 的标注轨道或图表的轨道上拖动以标记跨度。其边缘可拖动；**Analyze**
  随后使用该跨度作为窗口。
- **Analyze** 在你决定时才把分析窗口移到标注上；浏览栏从不重新框定分析。
- **Open the chart** 聚焦标注来自的工具。
- **Open in its own window** 在编辑时把长笔记放在图表旁边。
- **Next** / **Previous** 按时间顺序浏览笔记。
- 折叠栏后，Toolbar 保留计数；**Delete** 一次在所有地方删除该笔记。

| 按键 | 作用 |
| --- | --- |
| `N` | 在播放头处添加标注 |
| `Cmd/Ctrl+Shift+A` | 显示或隐藏 Annotations 栏 |
| `Cmd/Ctrl+Enter` | 分析所选标注 |
| `E` | 编辑所选标注 |
| `Cmd/Ctrl+Backspace` | 删除所选标注 |

## With an agent

标注是项目中 agent 应视为**用户所有**的部分，因此它们被写成记录，而不是聊天：

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

在桥接模式下，新标注会在该图表打开时快照实时图表。无头模式下，`save_project` 写出你传入的
标注——这样脚本能让项目带着发现一起留下。

`create_annotation`、`update_annotation`、`delete_annotation` 和
`set_selected_annotation` 仅在应用中可用；读取（`list_annotations`、`get_annotation`）
和写入整个项目可在无头模式下工作。

## From the command line

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` 接受标注对象的 JSON 数组——与 `--json` 打印的形状相同——而 `--to` 写出更改后的副本
而不是就地编辑，这是脚本中更安全的习惯。标注的冻结值随它一起移动，因此在应用中做的笔记
仅凭文件也能阅读。

Next: [比较两个项目](007_compare.md)
