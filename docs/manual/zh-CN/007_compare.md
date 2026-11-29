---
slug: 007-compare
locale: zh-CN
sourceCommit: c028c68
status: machine-translated
---

# 007 — 比较两个项目

**In short.** Hey Listen 比较**项目**，而不是一个窗口中的两条轨道：同一分析器作用于两段
录音，各自有自己的窗口、filter 和选项。重点不在于曲线不同，而在于它们的不同是否有你能够
信任的原因。

![一次比较及其差异和注意事项](../assets/007-compare.png)

## 建立比较

1. 在各自的窗口项目中打开第二段录音：**File → New Window**，然后打开或录制其音源。
2. 在第一个项目中，打开你关心的分析器。
3. 右键单击其标签页并选择 **Compare with…**（或在分析器聚焦时使用 **Analysis → Compare
   with…**），然后选择另一个项目。
4. 旁边打开一个比较标签页。A 是你起始的项目；B 是参考。
5. 先读标题。它列出双方——项目、窗口、声道——徽标说明它们是否**对齐**（**Aligned**）。

## 阅读差异

**图表。** 折线图把 A、B 和 Δ（B − A）画在一起，并以其自己的刻度在上方读数中显示差异
（`Δ mean`、`max |Δ|`、相关性）。热图或矩阵视图一次画一侧，并提供 A / B / Δ 切换，因为
同一画布上的两幅图像只会互相遮挡。

![切换到 Δ 的矩阵比较](../assets/007-matrix.png)

**提示条。** 图表上方，每个比较必须承认的事实各占一行安静的说明：

- *Delta over the common span …* ——两个窗口长度不同，因此差异只覆盖它们共有的部分。
- *1 setting differs — open to see it* ——例如声道、FFT 大小或窗函数。跨不同设置的差异不是
  差异。
- *Saved reference*、*Reference closed* 和 *The reference audio is stored with the
  comparison…* 描述 B 侧实际上是什么。

**相对时间。** 双方按各自分析窗口的起点对齐，因此长度不同的两段录音仍能公平比较。
**Fine-tune B** 在该相对轴上移动参考；**Reset** 将其归零。

## Advanced — 保留，以及差异何时不可靠

比较存在于所属项目中。关闭比较标签页或参考窗口会保留最后一次结果——实时更新停止，横幅会
说明这一点。参考下拉菜单重新指向同一标签页，而不是打开另一个，**Open reference** /
**Show reference** 把另一个项目带到前面。**Pop out to window** 给比较一个自己的窗口。

**已保存的**比较存储参考的窗口音频，因此在没有参考项目时也能重开，并在你更改 FFT 或工具
选项后仍能产生差异；参考的音频会在此侧的网格上重新分析。

当徽标显示 **Aligned** 且提示条安静时，信任差异。当网格不同、filter 不同或窗口几乎不重叠
时，把它当作指示：这些情况下差异可能来自设置而不是声音。

## With an agent

```text
list_projects  { }                                   # 标签、窗口、已保存的比较
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # 无头模式
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # 已保存的快照
```

回复携带双方的摘要、可比性事实、相对对齐以及按族的差异。`bOffset` 在相对轴上移动参考，
与 **Fine-tune B** 完全一样。B 是只读的：比较从不改变参考项目的音频、窗口、参数或标签页。

在声称存在差异之前，阅读 `mismatches` 和 `alignment.common`。最后一次成功的比较存储在
所属项目中，因此 `save_project` 会写入它，应用会把它作为比较标签页重新打开。
`open_project_window` 在你想要观察实时比较时在第二个窗口中打开参考。

## From the command line

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` 按绝对时间的交集裁剪双方，而不是在相对轴上比较。`--save` 写出带有参考快照的
所属项目——这就是批处理留下应用可重新打开的比较的方式。

Next: [倾听并用键盘操作](008_preview.md)
