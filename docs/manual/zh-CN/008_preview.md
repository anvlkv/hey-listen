---
slug: 008-preview
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 008 — 倾听并用键盘操作

**In short.** 试听是你检验解读的方式。走带播放分析窗口，图表跟随共享的播放头，键盘让你
无需离开录音就能框定窗口。

![波形下方的走带](../assets/008-transport.png)

## 播放窗口

1. 按 **Play**（或 `Space`）循环分析窗口。**Stop** 让播放头停在原处；回到起点按钮跳回。
2. 在 Toolbar 中选择**输出设备**和**增益**，并观察 **Level** 表。
3. 播放时移动分析窗口，预览会重新加载到新区域，而不是播放你已看不到的音频。
4. 打开速度弹出框更改速率。放慢改变你听到的，从不改变测量的。

刻度是对数的，因此半速和倍速感觉与正常同样遥远。试听时，播放头画在每个基于时间的图表上
——波形、频谱图、音高轨迹——因此你听到的时刻就是你能读到的时刻。

## Advanced — 循环、跟随与绑定

- **Loop**（默认开启）循环播放窗口；关闭后播放到结尾停止。
- **Follow the playhead** 滚动 Timeline，使正在播放的播放头保持可见。
- 位置读数为 `playhead / source duration`，与窗口无关。
- 无法启动的预览会在 Toolbar 中报告原因；一旦播放成功，重试会清除消息。

| 按键 | 作用 |
| --- | --- |
| `Space` / `Shift+Space` | 播放或暂停 / 停止 |
| `L` | 循环窗口 |
| `←` / `→` | 定位（可见范围的 1%）；`Shift` 为十步 |
| `Alt+←` / `Alt+→` | 按一个采样帧定位 |
| `Home` / `End` | 播放头到起点 / 结尾 |
| `F` | 跟随播放头 |
| `?` | 键盘快捷键 |

![键盘快捷键窗口：每条命令、其默认和当前组合键](../assets/008-shortcuts.png)

**更改绑定。** 窗口按类别列出每条命令及其当前组合键，外加原生菜单的固定按键（New、Open、
Save、Save As、New Window、Quit）。搜索命令，然后录制新绑定：`Escape` 取消，单独的
`Backspace` 解除绑定，已被另一条重叠范围的命令使用的组合键会被拒绝，而不是悄悄夺走。
**Reset all** 恢复默认值。重新绑定立即生效。

在搜索框中输入从不触发快捷键。

## With an agent

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` 默认使用当前分析窗口并循环它，因此 agent 可以指向它描述的时刻让你听到。播放需要
应用：无头模式下没有可播放的输出设备。

## From the command line

CLI 没有播放，也没有输出设备——这是有意的：批处理运行不应依赖扬声器。要凭耳朵检查一个
跨度，在应用中播放它，或在任何播放器中播放。要凭数字检查，在该窗口上运行分析器
（`--start`/`--end`，或 `--windows` 列表）。见 [测量窗口内容](005_analyzers.md)。

Next: [保存、撤销并导出数据](009_projects.md)
