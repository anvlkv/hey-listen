---
slug: 014-analysis-graphs
locale: zh-CN
sourceCommit: 028fffc
status: machine-translated
---

# 014 — 组合分析器、代码和图表

**简而言之。** 一个 **分析图** 将本手册中的工具组合成一个类型化数据流：分析器节点读取源数据和窗口，Rhai 代码节点转换其结果，图表接收节点绘制值，或者 `export` 接收节点写入文件。一个图会整体运行，随项目一起保存，并且与代理在 DOT 中驱动的图是同一个图。

![分析图：分析器、Rhai 代码和图表接收器节点](../assets/014-graph.png)

## 构建一个图

1. 在活动栏中打开 **图**，并选择 **分析图**。将打开一个基于默认示例的新项目：一个 *Spectrum* 分析器节点将数据输入 Rhai 增益转换器，该转换器再将数据输入 *Spectrum chart* 接收器。
2. 从带标签的调色板中添加一个节点：**分析器**（按侧边栏的章节分组）、**代码**（`rhai` 类型及其代码片段，按类别分组）或 **结果**（所有图表接收器，以及 *导出到文件* 接收器）。点击一个条目，或将其拖放到画布上。
3. 通过从输出端口拖拽至输入端口来连接节点。每个端口都标有其**族**（`spectrum`、`series`、`notes`、`scalar`、…）；左下角的图例将“族”映射为颜色，并将“轴”映射为线条图案。 图表接收端会进行“家族”校验，并拒绝不兼容的端口；而 `rhai` 或 `export` 输入端口则接受任何“家族”。
4. 在节点卡片上打开**参数**，可设置可选的**开始**/**结束**窗口、共享分析参数、工具本身的选项以及结果塑形。节点的值仅覆盖该项目中该节点的默认值。
5. 点击工具栏中的 **运行**。该图将对当前源数据和分析窗口进行计算；即使没有图表接收器，图仍会运行，因此仅用于计算的图同样有效。**清除**（垃圾桶按钮）可将图重置为默认示例。
6. 从“图表”侧边栏的**结果**部分打开图表——或通过汇出节点上的**打开图表**按钮打开。Run 不会自动为您打开图表。

![Rhai 代码选项卡，带有“运行”按钮和控制台](../assets/014-rhai.png)

## 编写一个 Rhai 节点

`rhai` 节点是沙箱化的转换层：它对分析器生成的内容进行过滤、重塑并推导出值。其卡片负责管理端口并打开代码标签页。

- **端口**位于卡片上。可以添加、重命名和删除 **输入**；添加、重命名和删除 **输出**，并为每个输出选择 **家族** 和 **轴**。输入顺序即脚本的参数顺序；输出端口索引按其名称的字母顺序排列。
- **编辑**（铅笔按钮）会在 Workbench 中打开该节点的 **Rhai 代码** 选项卡。该选项卡包含一个全高编辑器，提供已声明的输入端口作为代码补全选项，并配有专属的 **运行** 按钮、指向 [`https://rhai.rs/book/`](https://rhai.rs/book/) 的 **Rhai 文档** 链接，以及下方的 **控制台**。
- **脚本文件。** 节点默认运行内联 `script`。文件夹按钮则用于选择 `.rhai` 文件（相对于项目目录）；仅基于文件的节点会显示“文件”字段，其中包含用于浏览文件或返回内联脚本的按钮。`script` 和 `scriptFile` 互斥。
- **运行与控制台。** `print` 和 `debug` 的输出会被捕获（限定范围）并随运行结果返回：代码选项卡中的 **控制台** 会显示每一行，而节点卡片则显示最后一行。
- **沙箱。** 引擎会禁用 `import` 和 `eval`，且不注册任何宿主函数——脚本无法读取文件。每次运行均受操作、深度、字符串、数组和映射的限制。 除语言核心外，还提供了捆绑的 **rhai-sci**（统计与线性代数）和 **rhai-rand**（随机数）包。受限子集、入口函数规则以及各 Family 允许的返回形状均在 `rhai` 技能中：[`.agents/skills/rhai/SKILL.md`](https://github.com/anvlkv/hey-listen/blob/main/.agents/skills/rhai/SKILL.md)。

## 编写或绘制结果

- **图表接收器** — 每个图表渲染器都有一个 `viz:<kind>` 接收器（`viz:series`、`viz:spectrum`、`viz:spectrogram`、`viz:matrix`、`viz:events`、`viz:notes`、 `viz:modulation`、`viz:waveform`、`viz:scalar`）。它会在各自的标签页中绘制计算结果，并按接收器节点进行定位。 双击接收器的标题可为其命名；该名称即为其**结果**条目及其图表标题。其`xField` / `yField` / `colorField`参数将覆盖渲染器的默认映射。即使分析器的自身整形为紧凑模式，直接连接到分析器的图表仍会接收完整结果。
- **导出**（结果面板中的“导出到文件”选项）将输入写入文件而非绘制出来：`path` 表示绝对路径或相对于项目目录的相对路径（若文件夹不存在则自动创建），而 `format` 表示 `json` 或 `csv`。 其输入未指定类型，因此可接受分析器的形状化结果或Rhai端口的值。

## 高级 — 格式调整、文本处理和保存

**分析器节点参数。** 除了自身的工具选项外，每个分析器节点还携带：`start` / `end`（源数据的时间单位为秒；若为空则使用项目窗口），共享参数（`fftSize`、`hop` 作为 `fftSize`、`randomizedOverlap`、 `windowFn`、`channel`、`resampleTo`、`freqMinHz`、`freqMaxHz`），以及 MCP `run_analysis` 调用所采用的塑形参数：

- **仅摘要** (`summaryOnly`) 向规范摘要映射提供数据，而非数据本身。
- **包含数据** (`includeData`) 返回原始结果数组，而非紧凑的预览。该选项默认处于关闭状态，因此向分析器输入数据的 Rhai 节点会看到统计信息，而非数组——在脚本读取 `magDb` 或 `values` 之前，请将其打开（并设置 **最大点数** 以对数据进行稀疏化）。
- **最高分** (`maxPoints`) 在包含数据时会对序列和矩阵数组进行稀疏化处理。
- **轴**（`array` 或 `compact`）表示统一时间轴，即“每次”或 `{ start, hop, length, end }`。

**Rhai 值。** 分析器的成形结果以普通的 Rhai 映射或数组形式返回；未连接的输入则以单元 `()` 形式返回。单个输出直接返回该值；多个输出则返回以端口名称为键的映射。返回的值会根据声明的 Family 进行结构性校验。

**DOT 与项目文件。** 该图是项目内容：它连同节点位置一起保存在 `.heyl` 文件（`LAYOUT.graphs.analysis`）中，其编辑过程中的撤销/重做步骤也与项目的其余部分一同保存。 DOT 是用于数据交换和代理处理的标准文本形式：`get_graph { graph: "analysis" }` 会读取该文件，而 `set_analysis_graph` 会将编辑后的图发送进去。与 Filter 和 Synth 不同，分析编辑器本身没有 DOT 导入/导出按钮。 多端口节点的记录标签必须按“输入-输出”顺序列出其端口，且以方位字母开头的端口名称必须加引号；请直接采用 `get_node` 中的模板，切勿自行猜测。

**安装代理技能。**在工具栏的 **AI** 弹出窗口中（选中 **MCP** 后），点击 **安装技能** 会将捆绑的 `audio-analysis` 和 `rhai` 技能复制到您指定的文件夹中，这样您的代理就能拥有本章所述的相同技能库、DOT 规范和 Rhai 契约。 内置代理已预装这些技能——在 **Agent** 模式下，它会构建、验证并运行来自 [Chat](016_agent.md) 的相同图。

## 使用代理

```text
get_graph          { graph: "analysis" }                  # canonical DOT, layout and spec
list_nodes         { graph: "analysis" }                  # analyzers, viz:* sinks, rhai, export
get_node           { graph: "analysis", kind: "rhai" }    # one kind and its DOT skeleton
set_analysis_graph { graphFile: "graph.dot" }             # install and validate (or graph: null)
run_analysis_graph { summaryOnly: true }                  # compute the installed graph
run_analysis_graph { graphFile: "graph.dot", includeData: true, maxPoints: 256 }
```

- `get_graph` 返回 DOT、结构化 `spec` 以及（应用中的）编辑器 `layout`。`set_analysis_graph` 在安装时验证类型、参数、端口和边类型，因此任何无效的图在计算开始前都会被拒绝。
- `run_analysis_graph` 回答了 `{ graph, window, params, nodes, rhai, visualizers, exports }`。 `nodes` 将每个分析器 ID 映射到其摘要（以及在被询问时映射到其结果），`rhai` 将每个节点 ID 映射到其端口和捕获的 `console`，`visualizers` 将每个接收器 ID 映射到其值，而 `exports` 报告每个导出项的路径、格式和字节数。
- 该调用的 `summaryOnly` / `includeData` / `maxPoints` / `axis` 对响应进行了限定，与各节点自身的整形操作无关。在桥接环境中，运行已安装的图时，其图表也会显示在窗口中；而单次执行的 `graph` 不会触发任何标签页。
- 对于多行 DOT 图，建议传递 `graphFile`：JSON 字符串参数在解析器处理前可能会丢失换行符。
- 内置代理驱动与 Chat rail 相同的调用——分析器节点、`rhai` 转换、`viz:*` 和 `export` 接收器——详见 [016](016_agent.md)。

完整的说明——包括节点类型、端口和记录标签规则、封装以及注意事项——请参阅代理参考文档： [驱动分析引擎](audio-analysis/SKILL.md)、[分析图](audio-analysis/analysis-graphs.md)、[MCP 服务器](audio-analysis/mcp.md) 以及 [过滤器和合成图](audio-analysis/graphs.md)，其中均遵循通用的 DOT 规范。

## 从命令行

批处理 CLI 目前尚无分析图命令：`hey-listen-cli` 每次仅运行一个分析器（`analyze`），其 `nodes` 命令用于列出过滤器/合成器目录。 若要在脚本或持续集成（CI）中使用分析图，请配合 `hey-listen-cli --mcp` 无头 MCP 服务器以及 `set_analysis_graph` 和 `run_analysis_graph` 命令。

## 适用场景

该分析图复用了应用程序其余部分所使用的相同分析器、窗口和共享参数——具体示例请参见 [测量窗口内容](005_analyzers.md)、[进行一次端到端分析](012_tutorial.md) 以及 [高级分析：拆分频段并绘制调用图](015_advanced_analysis.md)。 关于音频图，请参阅 [塑造声音](004_graphs.md)。

返回 [手册索引](README.md)
