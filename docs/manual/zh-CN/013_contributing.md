---
slug: 013-contributing
locale: zh-CN
sourceCommit: ce35021
status: machine-translated
---

# 013 — 贡献想法、问题和代码

**简而言之。** Hey Listen 是免费的且属于公有领域，我们欢迎任何形式的贡献：无论是提交错误报告、提出功能建议，还是通过拉取请求修改代码。您可以手动操作，也可以将工作交给 AI 代理——该代码库的结构设计兼顾了这两种方式。

## 报告问题或提出功能建议

请提交一个[问题](https://github.com/anvlkv/hey-listen/issues)。一份有用的报告应包含以下内容：您操作了什么、预期结果是什么、实际发生了什么，以及从**“帮助”→“关于”**中查到的应用版本号。 一段简短的音频文件或一个 `.heyl` 项目 ([009](009_projects.md)) 通常比文字更能快速说明问题。

对于功能提案，请先描述问题，再提出解决方案。具体要实现的内容及其相关的布局限制，都记录在[路线图](../development/000_roadmap.md)及其旁边的設計说明中，因此符合开放里程碑的提案更容易被采纳。

## 发送代码更改

提交一个 [拉取请求](https://github.com/anvlkv/hey-listen/pulls)。小幅修改——例如错别字、失效链接或明显错误——可以直接提交为拉取请求。如果是规模较大的修改，或者涉及行为变更，请先提交一个问题，以便在开始工作前就设计方案达成一致。

在PR中，请描述问题、变更内容以及具体执行了哪些操作。请说明哪些内容尚未经过验证。如果UI变更没有附带变更前后的截图，将难以进行审核。

## 与经纪人合作

该代码库的设计初衷是供 AI 代理进行编辑，维护人员也是按照这种方式工作的。

1. 向代理提供 [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md)。它包含项目规则、文件布局和验证表。
2. 仓库中的技能位于 [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills) 之下：`audio-analysis`（本手册中的代理层）、`i18n` 以及 `remotion-*` 视频技能。 `AGENTS.md` — `tauri-2`、`solid-ts`、`solid-flow`、`solid-uplot`、`flexaudio`、 `fundsp-audio`、`oxiaudio`、`symphonia`、`dockview-vanilla`、`astro`、`tauri-webdriver-e2e` — 均已全局安装。
3. 一个优秀的代理会遵循项目自身的处理流程：阅读该领域的路线图和设计说明，在接触该领域之前**先**加载相应的技能，进行最小的修改，对修改内容进行验证，并报告结果。
4. 像审查任何人的补丁一样，审查它生成的内容。你对发送的内容负责。

## 手动操作

1. 分叉该仓库，并从 `main` 创建分支。
2. 请按照 [000](000_install.md) 进行配置和构建。仅需浏览器界面的工作只需执行 `npm run dev`，然后执行 `http://localhost:1420/preview.html`。
3. 对现有结构和风格进行有针对性的调整——不要进行“走马观花式”的重构，除非任务确实有必要，否则不要引入新的依赖项。
4. 验证已更改的范围，然后提交拉取请求。

## 惯例

这些规则由 CI 强制执行，并摘自 `AGENTS.md`：

- **保持文件简短。**源文件行数应控制在400行以内；[`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json)中的预算只会逐步减少，因此应拆分文件，而非增加行数。
- **不得复制代码块。**第二次复制意味着需要提取辅助代码。克隆门是一个棘轮机制：在同一处修改中，修复克隆并降低 [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) 中的 `threshold`。
- **一个列表，一个位置。** 选择一个“所有者”——一个枚举、一个文档或一个类型——然后让其他所有内容都链接到它或导入它。当两个接口必须保持一致时，添加一个测试，而不是注释。
- **使用类型化的标识符，而非字符串。** 在边界处解析一次标识符，然后在内部各处使用枚举；切勿添加并行的 `String`。
- **生成的文件已生成。** `src/bindings/` 源自 `cargo test` (ts-rs) —— 切勿手动编辑它，当边界类型发生变化时，请提交重新生成的结果。
- **翻译新文本。** 每个用户可见的字符串都位于`i18n`技能之后。

## 刷新个人最佳成绩前该跑什么

运行能够覆盖该变更的最窄范围的命令，然后停止。每个关注点仅执行一条命令——不要重复运行相同的检查点。

| 你变了 | 运行 |
| --- | --- |
| 前端类型或逻辑 | `npm run typecheck`；纯辅助函数也会得到 `npm run test:unit -- src/tests/<suite>.test.ts` |
| Rust 逻辑 | 将 `cargo check` 存入 `src-tauri/`；将 `cargo test -p <crate> <filter>` 加到已触发的测试中 |
| 边界类型（IPC / 项目） | `cargo test` — 它会再生成 `src/bindings/`；提交结果 |
| 仅限 UI、布局或 CSS | `npm run dev`，然后是 `http://localhost:1420/preview.html` |
| 首页、手册、路线图、致谢 | `npm run check:landing`; `npm run build:landing` |
| 端到端可见的行为 | `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts` |
| Lint / 格式 / 重复 / 大小 | 匹配的 `maid:*` 脚本；在移交前完整执行一次 `npm run maid` |

仅当捆绑包本身重要时才执行 `npm run build`；若缺少 `dist/`，则会阻塞 `cargo check`。

## 投稿许可

《Hey Listen》根据[Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE)发布，这是一项公共领域奉献协议。通过贡献内容，您即同意将您的贡献在相同条款下奉献给公共领域。
