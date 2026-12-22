---
slug: 013-contributing
locale: zh-CN
sourceCommit: 028fffc
status: machine-translated
---

# 013 — 贡献想法、问题和代码

**简而言之。** Hey Listen 是免费的且属于公有领域，我们欢迎任何形式的贡献：无论是错误报告、功能建议，还是以拉取请求形式提交的代码修改。您可以手动操作，也可以将工作交给 AI 代理——该代码库的布局同时支持这两种方式。

## 报告问题或提出功能建议

请提交一个 [问题](https://github.com/anvlkv/hey-listen/issues)。一份有用的报告应说明您做了什么、预期结果是什么、实际发生了什么，以及从 **帮助 → 关于** 中获取的应用版本号。一个简短的音频文件或一个 `.heyl` 项目 ([009](009_projects.md)) 通常比文字更能快速说明问题。

对于功能提案，请先描述问题，再提出解决方案。具体要实现的内容及其布局限制已在 [路线图](../development/000_roadmap.md) 及其旁边的設計说明中说明，因此符合开放里程碑的提案更容易被采纳。

## 提交代码修改

提交 [拉取请求](https://github.com/anvlkv/hey-listen/pulls)。小修小补——如错别字、失效链接或明显错误——可直接提交为拉取请求。对于规模较大的修改或行为变更，请先创建问题，以便在开始工作前就设计方案达成一致。

在拉取请求中，请描述问题、修改内容以及你实际执行的具体操作。请说明哪些内容尚未经过验证。如果进行界面修改却未提供修改前后的截图，将难以进行审核。

## 与智能代理协作

该代码库专为 AI 代理编辑而设计，维护者也采用这种方式进行维护。

1. 向您的代理提供 [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md)。其中包含项目规则、文件布局和验证表。
2. 仓库内的技能位于 [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills) 之下：`audio-analysis`（本手册的代理层）、`i18n` 以及 `remotion-*` 视频技能。 `AGENTS.md` — `tauri-2`、`solid-ts`、`solid-flow`、`solid-uplot`、`flexaudio`、 `fundsp-audio`、`oxiaudio`、`symphonia`、`dockview-vanilla`、`astro`、`tauri-webdriver-e2e` — 均已全局安装。
3. 优秀的代理应遵循项目自身的循环流程：阅读该领域的路线图和设计说明，在接触该领域之前加载相应的技能，进行最小改动，对改动内容运行验证，并报告结果。
4. 请像审查任何人的补丁一样审查生成的内容。您需对提交的内容负责。

## 手动处理

1. 分叉该代码库，并从 `main` 创建分支。
2. 请按照 [000](000_install.md) 进行配置和构建。仅在浏览器中进行 UI 开发的工作只需执行 `npm run dev`，然后执行 `http://localhost:1420/preview.html`。
3. 请针对现有结构和样式进行有针对性的修改——不要进行随意重构，除非任务确实需要，否则不要引入新的依赖项。
4. 验证修改范围后，提交拉取请求。

## 规范

这些规则由持续集成（CI）强制执行，并从 `AGENTS.md` 中总结如下：

- **保持“女仆”的绿色状态。** 源文件行数需控制在 400 行以内；[`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) 中的预算上限只会逐步降低，因此请拆分文件而非让行数超标。
- **禁止复制块。** 出现重复内容意味着需要提取辅助代码。克隆门槛具有棘轮机制：在同一次修改中修复克隆问题，并降低 [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) 中的 `threshold` 值。
- **一个列表，一个位置。** 选择所有者——一个枚举、一个文档、一个类型——并让其他所有内容都链接或导入它。当两个界面必须保持一致时，请添加测试代码而非注释。
- **使用类型化标识符，而非字符串。** 在边界处解析一次标识符，然后在内部各处使用枚举值；切勿添加并行的 `String`。
- **生成的文件即为生成结果。** `src/bindings/` 源自 `cargo test` (ts-rs) —— 切勿手动编辑它，并在边界类型发生变化时提交重新生成的结果。
- **翻译新文本。** 所有用户可见的字符串都紧跟在 `i18n` 技能之后。

## 提交 PR 之前需要执行的操作

运行能覆盖该更改的最窄范围命令，然后停止。每个问题仅执行一条命令——请勿重复运行相同的门控操作。

| 您修改了 | 运行 |
| --- | --- |
| 前端类型或逻辑 | `npm run typecheck`；纯辅助函数也会得到 `npm run test:unit -- src/tests/<suite>.test.ts` |
| Rust 逻辑 | 将 `cargo check` 改为 `src-tauri/`；对于已修改的测试用例，请添加 `cargo test -p <crate> <filter>` |
| 边界类型（IPC / 项目） | `cargo test` — 它会重新生成 `src/bindings/`；提交结果 |
| 仅限 UI、布局或 CSS | `npm run dev`，然后是 `http://localhost:1420/preview.html` |
| 入门指南、手册、路线图、致谢 | `npm run check:landing`; `npm run build:landing` |
| 端到端可见的行为 | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| 代码检查 / 格式调整 / 重复检测 / 文件大小 | 匹配的 `maid:*` 脚本；在移交前完整执行一次 `npm run maid` |

仅当捆绑包本身重要时才运行 `npm run build`；缺少 `dist/` 会阻塞 `cargo check`。

## 贡献许可

Hey Listen 根据 [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE) 发布，这是一项公共领域奉献协议。通过贡献，您同意您的贡献将按照相同的条款奉献给公共领域。
