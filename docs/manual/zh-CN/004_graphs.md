---
slug: 004-graphs
locale: zh-CN
sourceCommit: 58098e1
status: machine-translated
---

# 004 — 塑造声音

**简而言之。** 有两种图编辑器可以改变音频：**Filter** 在任何分析器处理源信号之前对其进行处理，而 **Synth** 则生成自己的源信号。两者均由相同的节点构建，并采用相同的文本格式。

![一个滤波器链：输入、音色塑造、空间处理和限幅器](../assets/004-filter.png)

## 构建信号链

1. 在活动栏中打开 **Graphs**，并选择 **Filter** 或 **Synth**。
2. 添加节点：在调色板中搜索，然后单击该节点，或将其拖拽到画布上。将节点**拖放到连接线上**会将其插入两个节点之间。
3. 通过从一个标有标签的端口拖动到另一个端口来连接节点。不兼容的端口会被拒绝连接，而非强行连接。
4. 在节点的卡片上调整其参数。通过其上下文菜单可重置该节点。
5. 如果图形位置偏移，请点击 **布局**；画布会自动调整以适应结果。

![调色板，可在此搜索所有节点类型](../assets/004-palette.png)

要收听并测量经过滤波的信号，请在“时间轴”工具栏中启用 **Filter**。启用该功能后，所有分析器、预览窗口和波形图均会读取经过处理的信号；通过比较两个波形，即可验证图形处理的效果。

对于合成器而言，图形仅是操作配方：打开 **音源**，选择 **合成器（图形）**，设置 **时长**，然后点击 **渲染**。参见 [打开、录制或合成音源](002_sources.md)。

## 嵌套子系统

一个图可以嵌套另一个图。嵌套节点会显示缩略图；在单独的标签页中打开它进行编辑，父节点会随着你的编辑实时更新。当一个信号链需要嵌入另一个信号链中时（例如混响发送、鼓声部、共享音色阶段），请使用子系统，而不是将该信号链的节点复制到每个音色补丁中。

![一个带有监听点的嵌套子系统](../assets/004-subsystem.png)

## 高级 — 输出、表格和 DOT

- **多个输出。**将每个分支连接到其专属的 `Output` 节点。每个输出都是一个独立的通道，以独立的通道线形式绘制，因此一个滤波器可以并排显示三个频段。图中的 `Input` 节点用于选择每个分支读取的 *源* 通道。
- **监听。** 添加一个 `snoop` 节点来截取信号，并在调整图时实时观察其电平。
- **表格。** 表格节点（波表、音符序列）会随图形一起携带其行数据，并在独立的标签页中进行编辑或导入。
- **独立窗口。**右键单击图形标签页，选择 **弹出到窗口**，即可在工作台旁编辑一个大型画布。两个位置显示的都是同一张图形。
- **文本即格式。** **导出**会生成一个 DOT 文件；**导入**则会读取该文件。相同的文本既驱动 CLI，也驱动代理程序，因此一个补丁可以离开应用程序并原样返回——包括嵌套系统及其内部的表格。

| 关键点 | 是否 |
| --- | --- |
| `Cmd/Ctrl+Enter` | 从图表选项卡中渲染合成器 |

撤销和重做操作将与项目其余部分一起应用于图编辑；请参阅 [保留、撤销和导出数据](009_projects.md)。

## 使用代理

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

DOT 字符串是双向通信的标准形式：读取图结构、编辑文本、将其发回。`list_nodes` 和 `get_node` 来自解析器和编辑器共同读取的同一张表，因此代理看到的端口名称就是应用程序接受的端口名称。

## 从命令行开始

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

在 `analyze` 和 `synth` 处，`--filter` 会应用该运行的图；在 `project` 处，该图将连同其“应用”或“旁路”状态一起保存到文件中。

下一节：[测量窗口中的内容](005_analyzers.md)
