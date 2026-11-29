---
slug: readme
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# Hey Listen — 用户手册

Hey Listen 测量声音，并把你学到的东西留在它旁边。本手册依照你今天就能打开的应用编写，
一章对应一项任务。

## 从问题开始

| 你想… | 阅读 |
| --- | --- |
| 找出录音中某个事件发生的位置 | [001](001_shell.md)，然后 [003](003_timeline.md) |
| 用数字了解某一刻听起来如何 | [005](005_analyzers.md) |
| 清理或分离信号的一部分 | [004](004_graphs.md) |
| 保存你做过的决定及其证据 | [006](006_annotations.md) |
| 把一段录音与另一段对照 | [007](007_compare.md) |
| 试听窗口并脱离鼠标工作 | [008](008_preview.md) |
| 保存项目，或把数据取走 | [009](009_projects.md) |
| 导入音频，或生成音频 | [002](002_sources.md) |
| 让 agent 先做第一遍 | 任一章的 *With an agent* 层，然后 [agent 参考](../en/audio-analysis/SKILL.md) |

> agent 参考（API、MCP 与 CLI）仅提供英文版本。

## 每一章如何分层

先读开头一次；之后跳到你需要的那一层。中间一节按它完成的任务命名，而不按固定阶段。

| 层 | 它给你什么 |
| --- | --- |
| **In short** | 本章回答的问题，用几句话说明。 |
| **任务**（以章名命名） | 按你实际操作顺序完成工作的步骤。 |
| **Advanced — 选项与按键** | 该区域内的每个控件，以及只属于它的快捷键。 |
| **With an agent** | 完成同样工作的 Model Context Protocol (MCP) 工具。 |
| **From the command line** | 用于批处理、脚本或 CI 的 `hey-listen-cli` 命令。 |

agent 是可选的协作者，而不是应用内部知道答案的东西。手动使用窗口和 CLI 本身是完整的。
凡涉及模型的地方——心理声学分析器——手册都会说明，并说明数字依赖于什么。

## 章节

| 章节 | 回答 |
| --- | --- |
| [001 — 熟悉窗口](001_shell.md) | 哪个区域放什么，以及标签页如何工作 |
| [002 — 打开、录制或合成音源](002_sources.md) | 音频从哪里来，存储在哪里 |
| [003 — 在 Timeline 上界定问题](003_timeline.md) | 什么是分析窗口；缩放、声道、吸附 |
| [004 — 塑造声音](004_graphs.md) | Filter、Synth、子系统与 DOT 交换 |
| [005 — 测量窗口内容](005_analyzers.md) | 哪个工具回答哪个问题，以及如何阅读 |
| [006 — 保留你的发现](006_annotations.md) | 标注：笔记、冻结数值、轨迹 |
| [007 — 比较两个项目](007_compare.md) | A/B 与 Δ、对齐，以及差异何时不可靠 |
| [008 — 倾听并用键盘操作](008_preview.md) | 走带、速度、快捷键与重新绑定 |
| [009 — 保存、撤销并导出数据](009_projects.md) | `.heyl` 文件、撤销、JSON/CSV/PNG/音频导出 |
| [010 — 更改外观、更新、查看日志](010_appearance_and_log.md) | 主题、更新、CLI 安装、应用日志 |
| [011 — 出错时怎么办](011_errors.md) | 故障出现在哪里，以及如何恢复 |

## 一个示例项目

示例来自同一段录音：一首格里格前奏曲，以 31 秒的循环作为分析窗口，并带有记录为何选择
该循环的标注。打开该项目并跟随一章操作时，一张图里的数字会与下一张一致。比较那一章会加入
第二个更短的项目，以便有可对照的对象。

## 同样的工作，交给 agent

agent 通过 Model Context Protocol (MCP) 或批处理 CLI 驱动同一个引擎。
该接口的参考与手册放在一起，因此两者不会互相矛盾：

| 页面 | 涵盖 |
| --- | --- |
| [驱动分析引擎](../en/audio-analysis/SKILL.md) | 使用哪个接口，以及两者共享的工作流 |
| [MCP server](../en/audio-analysis/mcp.md) | 工具、标签页、窗口、项目、标注、导出 |
| [Batch CLI](../en/audio-analysis/cli.md) | `analyze`、`nodes`、`synth`、`compare`、`project`、`annotations` |
| [Analyzers](../en/audio-analysis/analyzers.md) | 每个工具的用途，以及何时不适用 |
| [Filter and synth graphs](../en/audio-analysis/graphs.md) | 节点目录、DOT、子系统、声音设计 |

上面的每一章都以完成其工作的一两次调用结束，因此 agent 层永远不会远离你学习任务的地方。

> agent 参考仅提供英文版本。
