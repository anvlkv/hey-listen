---
slug: 010-appearance-and-log
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 010 — 更改外观、更新、查看日志

**In short.** 外观是个人设置，不是项目设置：它按应用存储，并同时为图表、图编辑器以及外壳
设定样式。菜单的同一个角落安装 CLI 并在你需要查看应用做了什么时打开日志。

![Appearance 弹出框](../assets/010-appearance.png)

## 更改外观

1. 在 Toolbar 中打开 **Appearance**。
2. 如果一切显得太小或太大，设置 **Text size**。
3. 选择 **Mode**——*Auto*、*Dark* 或 *Light*。*Auto* 跟随你的系统。
4. 分别选择 **Dark theme** 和 **Light theme**，使每个模式保持自己的外观。

主题立即应用，作用于 Workbench 以及其中绘制的图表。

## 查找帮助、更新与日志

- *Help → Hey Listen Manual*（`F1`）在它自己的窗口中打开本手册。这是随应用捆绑的副本，
  因此每一章都能离线使用；指向网络的链接会在浏览器中打开，而不是替换页面。
- *Help → Check for Updates…* 检查并在 About 对话框中报告。
- *Help → Install Command Line Tool…* 读取真实的安装状态并提供匹配的操作：不存在时为
  **Install**，过旧时为 **Update**，否则为 **Repair**，外加 **Uninstall**。已安装副本的
  版本跟随应用。
- *Help → Show Log…* 在应用日志上方打开一个窗口；*Open Log Folder* 显示文件。

![日志窗口，带有其筛选和跟随开关](../assets/010-log.png)

每次分析和比较在开始和结束时都会写入，包含耗时和结果，并在仍在运行时重复——因此慢速运行
可以被识别，而不是静默。

## Advanced — 主题即文件

- **Import** 一个 `.heyltheme` 文件以添加主题，**export** 当前主题以分享，**delete** 不再
  需要的主题，或显示主题文件夹以手动编辑文件。
- **图表也有主题。** 图表的颜色来自主题，因此在一个主题下拍摄的截图与该主题下的应用一致。
- 主题只是外观：它从不改变项目、测量或导出的值。
- 主题偏好按应用存储，而不是在 `.heyl` 文件中。

## With an agent

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # 完整调色板
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

主题偏好是应用级的，不写入项目，因此设置它的 agent 改变你的窗口，而不是文件。无头模式下
只列出捆绑的主题。

分析日志是文件，不是 MCP 资源：如需解释慢速运行，从磁盘读取它。

## From the command line

```sh
hey-listen-cli --version     # CLI 的版本跟随应用的版本
hey-listen-cli --help
```

CLI 没有主题：它打印数据，而不是窗口。它链接同一个核心，因此由脚本计算的结果和屏幕上计算
的结果携带相同的数字和相同的信封。

Next: [出错时怎么办](011_errors.md)
