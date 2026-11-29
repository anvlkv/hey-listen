---
slug: 004-graphs
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 004 — 塑造声音

**In short.** 两个图编辑器改变音频：**Filter** 在任何分析器看到音源之前处理它，**Synth**
生成自己的音源。两者由相同的节点构建，并共享相同的文本格式。

![一条 filter 链：输入、音色整形、空间和限制器](../assets/004-filter.png)

## 构建一条链

1. 在活动栏打开 **Graphs**，选择 **Filter** 或 **Synth**。
2. 添加节点：在面板中搜索后点击，或拖到画布上。把节点**放到连线上**会将它插入两个节点之间。
3. 从一个带标签的端口拖到另一个端口来连接节点。不兼容的端口会被拒绝，而不是连接。
4. 在节点卡片上调整参数。其上下文菜单会重置节点。
5. 若图变得凌乱，点击 **Layout**；画布会适配结果。

![面板，可搜索每一种节点类型](../assets/004-palette.png)

要试听并测量滤波后的信号，在 Timeline 工具栏中打开 **Filter**。应用期间，每个分析器、
预览和波形都读取处理后的信号；比较两条波形是检查图做了什么的方法。

对于 synth，图只是配方：打开 **Sources**，选择 **Synth (graph)**，设置 **Length**，然后
点击 **Render**。见 [打开、录制或合成音源](002_sources.md)。

## 嵌套子系统

一个图可以嵌套另一个图。嵌套节点显示缩略图；在它自己的标签页中打开即可编辑，父图会随之
更新。当一条链属于另一条链时——混响送出、鼓声、共享音色级——使用子系统，而不是把它的
节点复制到每个 patch。

![带有 snoop 抽头的嵌套子系统](../assets/004-subsystem.png)

## Advanced — 输出、表格与 DOT

- **多个输出。** 将每条分支接到自己的 `Output` 节点。每个输出是自己的声道，绘制为自己的
  轨道，因此一个 filter 可以并排显示，比如三个频段。图的 `Input` 节点选择每条分支读取的
  *源*声道。
- **Snoop。** 添加 `snoop` 节点抽取信号，并在调整图时实时观察其电平。
- **表格。** 表格节点（波表、音符序列）随图携带其行，并在各自的标签页中编辑或导入。
- **自己的窗口。** 右键单击图标签页并选择 **Pop out to window**，在 Workbench 旁编辑大画布。
  两个地方是同一个图。
- **文本即格式。** **Export** 写出 DOT 文件；**Import** 读回一个。同一文本驱动 CLI 和
  agent，因此 patch 可以离开应用并原样返回——包括嵌套系统及其中的表格。

| 按键 | 作用 |
| --- | --- |
| `Cmd/Ctrl+Enter` | 从图标签页渲染 synth |

撤销和重做随项目其余部分应用于图编辑；见
[保存、撤销并导出数据](009_projects.md)。

## With an agent

```text
get_graph         { graph: "filter" }          # 规范 DOT，以及编辑器布局
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # 仅应用
render_synth      { graph, seconds: 8 }         # 渲染并作为音源采用
list_nodes        { }                           # 类型、端口、参数范围
get_node          { kind: "reverb" }            # 默认值下的 DOT 骨架
```

DOT 字符串在双向都是规范形式：读取图，编辑文本，发回。`list_nodes` 与 `get_node` 来自
解析器和编辑器读取的同一张表，因此 agent 看到的端口名就是应用接受的端口名。

## From the command line

```sh
hey-listen-cli nodes                        # 每种节点类型
hey-listen-cli nodes reverb                 # 它的参数和一个可直接用的 DOT 骨架
hey-listen-cli synth pad.dot --seconds 8    # 渲染一个 synth 图
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`analyze` 和 `synth` 上的 `--filter` 为该次运行应用图；在 `project` 上则连同其应用/旁路
状态一起保存到文件。

Next: [测量窗口内容](005_analyzers.md)
