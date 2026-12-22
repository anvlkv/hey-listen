---
slug: 015-advanced-analysis
locale: zh-CN
sourceCommit: 028fffc
status: machine-translated
---

# 015 — 高级分析：将频段拆分并绘制鸣叫图谱

**简而言之。** 另一个基于不同录音的案例：一个 **多输出滤波器** 将一段带有噪声的鸟鸣录音拆分为三个频带，分别输出到三个输出通道；一个 **分析图** 将其分析器和 Rhai 变换固定到关键频带上，随后绘制频谱、峰值频率和音高轨迹，并作为命名结果输出。

## 该案例

该录音为时长 25.2 秒、采样率为 22.05 kHz 的单声道音频（一段在嘈杂田野环境中录制的鸟鸣声）。问题非常具体：

- 哪个频段承载了鸣叫声？
- 在最响亮的鸣叫中，鸣叫的峰值频率是多少？
- 该鸣叫的音高是多少——追踪器在何处未检测到声音？

在时间轴上选定 **10.0 → 16.0 秒** 的时间段：这是鸣叫声最清晰的部分。以下所有操作仅针对该时间窗口进行；请在窗口读数旁边的铅笔图标处输入边界值，以便“起始时间”、“结束时间”和“持续时间”同时生效。

## 1. 将录音划分为频带

打开 **图形 → 滤波器图形**。该滤波器图形将一个输入路由至 **多个 `output` 节点**，每个节点位于独立的通道上：

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

这三个输出是**频带**：通道 0 是 800 Hz 以下的低频噪声，通道 1 是鸣叫频带（2.5–8 kHz），通道 2 是 9 kHz 以上的空气声。可通过文件夹按钮从 `.dot` 文件导入图形，或手动连接端口——端口具有类型，不兼容的连接将被拒绝。 有关图形编辑器和节点目录，请参阅 [塑造声音](004_graphs.md)。

在“时间轴”工具栏中**启用“滤波器”**，以便每个分析器、预览和波形均读取图形的输出。由于该图形声明了多个输出，因此“滤波器”选项卡提供了**“输出”**选择器；它设置了共享分析 `channel`：

| 输出 | 频带 | 频谱显示的内容 |
| --- | --- | --- |
| 输出 1（通道 0） | 低频轰鸣，低于 800 Hz | 86 Hz 附近有一个低峰值，衰减约 32 dB |
| 输出 2（通道 1） | 呼叫频段，2.5–8 kHz | 鸟鸣声——峰值接近 5.37 kHz |
| 输出 3（通道 2） | 空气，高于 9 kHz | 几乎什么都没有 |

通过选择相应输出通道，可逐个频段进行分析：同一“频谱”选项卡可在不更改源信号、采样窗或图形的情况下，在另一个通道上重新运行。这正是多输出滤波器的核心价值——可量化的分离效果，而非需要凭猜测的混音结果。

## 2. 在一个图中绘制鸣叫频带

打开 **图表 → 分析图**。保存的图表与手动输入的数据流执行相同的处理流程（[组合分析器、代码和图表](014_analysis-graphs.md)）：

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

`rhai`节点的脚本来自“代码”调色板中的*峰值频率*示例（`fn main(spec)`位于`freqs`和`magDb`之上；完整脚本位于该节点的“代码”选项卡中）。

- **分析器节点会绑定其自身的通道。** 由于 `spectrum` 和 `pitchYin` 均携带 `channel: 1`（鸣叫频段），因此该图不依赖于“滤波器”选项卡中当前显示的任何输出通道。节点的共享参数仅针对该节点本身覆盖项目级参数。
- **整形（Shaping）是节点参数。** `spectrum` 会将 `includeData: true` 设为 1（并将 `maxPoints` 设为“thin”），因为 Rhai 节点会读取其 `magDb` 和 `freqs` 数组；`pitchYin` 直接向其图表接收器（chart sink）提供数据，因此无论整形设置如何，接收器都会获得完整的结果。
- **Rhai 是粘合层。** 其脚本将最强频段的频率作为类型化的 `scalar` 返回；`print` 输出将显示在代码标签页的 **控制台** 以及节点卡片上。确切的契约在 `rhai` 技能中（`skills/rhai/SKILL.md`）。
- **接收器即为命名结果。**双击接收器的标题可为其命名；该名称即为“图表侧边栏”中的**结果**条目以及图表标题。运行图表不会自动打开图表——请从侧边栏中打开结果，或通过节点上的**打开图表**功能进行操作。

点击图形工具栏中的**运行**按钮（或在Rhai代码选项卡中点击——两者均可运行整个图形）。这三组读数来自对一个窗口的一次遍历：

| 结果 | 值在 10.0–16.0 秒之间 | 为何值得信赖 |
| --- | --- | --- |
| *调用峰值 (Hz)* | 5372.53 | Rhai 读取的鸣叫频带频谱中强度最高的频点 |
| *鸣叫频带频谱* | 峰值 −32.07 dBFS | 由频谱接收器绘制的第 1 通道的完整频谱 |
| *鸣叫频段音高* | 中位数 889.31 Hz，42.75 % 为有声音 | YIN 仅在有声叫声中报告基频 |

音高轨迹中的间隙是答案的一部分：对于复音或含噪声的音源，远低于 100% 的有声比例是准确的读数，而非分析失败。在相信任何数值之前，请先检查窗口和通道——图表中同时显示了这两项信息。

## 进阶 — 注意事项

- **通道规则。** 滤波器选项卡中的 **输出** 设置了共享的 `channel`；分析器节点自身的 `channel` 会覆盖该节点的输出设置。当滤波器选项卡的输出发生变化时，将通道固定在特定频段的图仍会给出相同的结果——这就是固定通道的原因。
- **`includeData` 用于 Rhai，而非接收器。** 直接连接到分析器的图表接收器始终接收完整结果；Rhai 节点则仅看到紧凑的预览（统计数据，无数组），除非启用了 `includeData`。
- **一个滤波器，三种视图。** 滤波器图位于预览和所有分析器之前；时间轴通道按每个输出通道显示一条通道，因此您可以查看该图生成的频带。
- **保存文件。** 滤波器图和分析图均与窗口、参数及注释一同保存在 `.heyl` 文件中——重新打开项目后，该处理步骤将保留在您离开时的位置。

## 这部电影，由马克

| Mark | 涵盖内容 |
| --- | --- |
| 0:06 | 录音、源音轨、10–16 秒的窗口 |
| 0:18 | 输入开始时间 / 结束时间 / 时长 |
| 0:27 | 三频段滤波器图：一个输入，三个输出 |
| 0:38 | 开启滤波器，选择输出 2（鸣叫频段） |
| 0:49 | 鸣叫频带的频谱峰值位于 5.4 kHz 附近 |
| 0:59 | 输出 1 —— 轰鸣声 —— 位于同一频谱选项卡中 |
| 1:09 | 鸣叫频段分析图：通道绑定分析器、Rhai 变换、接收器 |
| 1:21 | Rhai 代码标签页：输入 magDb 和 freqs，输出 peakHz |
| 1:33 | 运行整个图形；侧边栏中将显示三个命名结果 |
| 1:43 | 鸣叫峰值读数：5372.5 Hz |
| 1:51 | 鸣叫频带频谱图 |
| 2:01 | 鸣叫频段的音高轨迹、间隙等所有内容 |

## 使用智能代理

同一种情况，每次移动调用一次：

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph` 在安装时验证类型、参数、端口和边类型，因此任何计算开始前，无效的图都会被拒绝。`run_analysis_graph` 返回每个节点的摘要和每个汇的值；完整内容请参见代理参考文档：[分析图](audio-analysis/analysis-graphs.md) 和 [滤波器与合成图](audio-analysis/graphs.md)。

## 在命令行中

批处理 CLI 会以无界面模式执行相同的处理流程：

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0` 代表低频轰鸣，`channel=1` 代表鸣叫频段；输出通道即滤波器图中的 `output` 个节点，与应用程序读取的结果完全一致。

## 适用场景

本案例将 [塑造声音](004_graphs.md) 和 [编写分析器、代码和图表](014_analysis-graphs.md) 结合应用于真实录音；[进行一次端到端分析](012_tutorial.md) 则是对同一工作台的首次处理。

返回 [手册索引](README.md)
