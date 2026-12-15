---
slug: 004-graphs
locale: zh-CN
sourceCommit: ce35021
status: machine-translated
---

# 004 — 塑造声音

**简而言之。** 两种图形编辑器会改变音频：**Filter** 在任何分析器处理源信号之前对其进行处理，而 **Synth** 则自行生成源信号。两者均由相同的节点构建而成，并采用相同的文本格式。

![一个滤波器链：输入、音色塑造、空间效果和限幅器](../assets/004-filter.png)

## 构建一条链

1. 在活动栏中打开**图**，然后选择**过滤器**或**合成**。
2. 添加节点：在调色板中搜索，然后单击该节点，或将其拖动到画布上。将节点拖放到**连接线上**，会将其插入两个节点之间。
3. 通过从一个标有标签的端口拖动到另一个端口来连接节点。不兼容的端口将被拒绝，而非连接。
4. 在节点的卡片上调整其参数。通过其右键菜单可重置该节点。
5. 如果图表发生偏移，请按 **布局**；画布会自动调整以适应结果。

![调色板，可在此搜索每种节点类型](../assets/004-palette.png)

要收听并测量经过滤波的信号，请在“时间轴”工具栏中启用**滤波器**。启用该功能后，所有分析器、预览窗口和波形图都会显示经过处理的信号；通过比较这两个波形，即可检查滤波器对信号产生了何种影响。

对于合成器而言，图形仅是配方：打开 **音源**，选择 **合成器（图形）**，设置 **长度**，然后点击 **渲染**。请参阅 [打开、录制或合成音源](002_sources.md)。

## 嵌套子系统

一个图形可以嵌套另一个图形。嵌套的节点会显示一个缩略图；在单独的标签页中打开它进行编辑，父节点会随着你的编辑实时更新。当一条信号链需要嵌套在另一条内部时（例如混响发送、鼓声部、共享音色阶段），请使用子系统，而不是将该信号链的节点复制到每个音色补丁中。

![一个带有监视抽头的嵌套子系统](../assets/004-subsystem.png)

## 高级 — 输出、表格和 DOT

- **多个输出。**将每个分支连接到其对应的 `Output` 节点。每个输出都是一个独立的通道，绘制为独立的通道条，因此一个滤波器可以并排显示三个频段。图中的 `Input` 节点用于选择每个分支读取的 *源* 通道。
- **Snoop。** 添加一个 `snoop` 节点来采样信号，并在调整图表时实时观察其电平。
- **表格。** 表格节点（波表、音符序列）会随图形一起显示其行，并可在各自的标签页中进行编辑或导入。
- **独立窗口。**右键单击图表选项卡，选择 **弹出到窗口**，即可在工作台旁边编辑一个大型画布。这两个位置显示的都是同一张图表。
- **采用文本格式。** **导出**会生成一个 DOT 文件；**导入**则会读取该文件。相同的文本既可驱动 CLI，也可驱动代理，因此补丁可以离开应用程序并原样返回——包括嵌套系统及其内部的表。

| 关键 | 是否 |
| --- | --- |
| `Cmd/Ctrl+Enter` | 从“图”选项卡中渲染合成器 |

“撤销”和“重做”操作适用于与项目其余部分关联的图编辑；请参阅 [保留、撤销和导出数据](009_projects.md)。

## 通过经纪人

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

DOT 字符串在两个方向上都是规范形式：读取图、编辑文本、将其发回。`list_nodes` 和 `get_node` 来自解析器和编辑器读取的同一张表，因此代理看到的端口名就是应用程序接受的端口名。

## 在命令行中

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

在 `analyze` 和 `synth` 上，`--filter` 会为该运行应用一个图；在 `project` 上，该图会连同其“应用”或“旁路”状态一起保存到文件中。

下一步：[测量窗口中的内容](005_analyzers.md)
