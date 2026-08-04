# Translation Notes — 12_SIS_Electrospinning_Thrombotic_2020

本文档记录术语决策、低置信度/跳过内容、存疑图与排版说明，供复查与后续问题解答使用。

## 1. 交付文件

- `paper.md` — 全文中英对照精读器（主交付物）
- `source_map.json` — 稳定源锚点（69 个块：正文 S001–S033、标题 H001–H026、图注 C001–C008、公式 E001–E002；8 个图；2 个公式；术语表）
- `assets/fig1.png`–`fig8.png` — 已裁剪的图 1–图 8
- 本文档

## 2. 跳过的内容（有意为之）

- **p.1 期刊样板文字**（Full Terms & Conditions、期刊信息、引用格式、Crossmark 等）：非正文，跳过，未翻译。
- **参考文献列表**（p.10–14，[1]–[44]）：按约定跳过，未翻译。正文内引用编号 [n] 均在译文中原样保留。
- **补充材料图 S1–S6**：不在交付 PDF 范围内，正文中仅保留对其的引用（"图 S1/S2/S3/S4/S5/S6，补充材料"），未裁剪、未做图卡。
- 页眉"Accepted Manuscript"与页码"1"等排版杂讯：跳过。

## 3. 公式还原与置信度

- **E001（Eq. (1)，p.5，溶血率 HR）**：PDF 版式为上下分式的 OCR 乱序，还原为
  HR(%) = (OD_test − OD_neg) / (OD_pos − OD_neg)。
  注意：PDF 原式**未显式写出 ×100**，而溶血率按惯例以百分比计（需 ×100）。已按原样转录并标注，置信度：中。
- **E002（Eq. (2)，p.5，血凝块形成指数 BCI）**：PDF 版式中"00"字样还原为 ×100，即
  BCI_index = (OD_sample / OD_blank) × 100。置信度：中。
- 两式均为公式转录，未裁剪为图片；如须精确核对请对照 p.5 原 PDF。公式不含任何自定义宏，Markdown 数学渲染无兼容性问题。
- 文中其余数字/单位（如 3.0 ± 2.3 μm、12 kV、2.0 mL/h、15 wt%、8:2:1 等）照录原文。

## 4. 术语决策（Terminology Ledger 摘要）

- **SIS** 统一译为"聚苯乙烯-聚异戊二烯-聚苯乙烯（三嵌段）共聚物"，首次出现展开，后文用 SIS。
- **F127-DA**（acylated Pluronic F127）统一译为"酰基化 Pluronic F127"；F127 有时单独写作 F127/Pluronic F127，译文中保留原文缩写。
- **AA-2G** 首次出现展开为"2-O-D-吡喃葡萄糖基-L-抗坏血酸（AA-2G）"。
- **反应性静电纺丝（reactive electrospinning）**、**硫醇-烯交联（thiol-ene crosslinking）**、**相分离（phase separation）**、**核壳结构（core-shell structure）** 为全文固定译法。
- **BCI**（blood-clotting index）译为"血凝块形成指数"；**HR**（hemolysis ratio）译为"溶血率"；**PRP/PPP** 译为"富血小板血浆/乏血小板血浆"；**WCA** 译为"水接触角"。
- 缩写在首次出现处给出全称后统一使用缩写，全文保持一致。

## 5. 原文笔误与不一致（译文已按规范术语处理，并保留原样标注）

| 原文 | 规范 | 位置 |
|---|---|---|
| FTIC Annexin V | FITC-Annexin V | 2.6.2（p.6） |
| HAECs（多处） | HUVECs | 3.5 节（p.8–9） |
| phosphatidylerine | phosphatidylserine（磷脂酰丝氨酸） | 3.5 节第 2 段（p.9） |
| Non-cross-inked | non-cross-linked | 3.3 节（p.8） |
| elctrospun | electrospun | 3.4 节（p.8） |
| 动物模型：昆明小鼠（Kunming mice，2.7）/ 植入大鼠（rats，2.7）/ 昆明大鼠（Kunming rats，3.6） | 原文自身不一致 | 2.7 与 3.6 |
| 24-well 与 48-well 混用（2.6.1 细胞毒性试验） | 原文自身不一致 | p.5–6 |

以上均按原文忠实翻译，不擅自改写；译文内以括号注记说明，详见 paper.md 对应块与"阅读提示"。

## 6. 存疑图（approximate）

- `assets/` 下 8 张图卡为**用户流水线预裁剪**（bbox 见 `figure_map.json`），本次精读流程**未逐幅与 PDF 原图比对校验**，故裁剪框一律视为 **approximate**。
- 图片在本会话环境中无法渲染预览（Read 工具返回 Unsupported Image），各图卡的 **Reading note** 依据图注与正文文字撰写，未逐像素核对图内数据细节；如需精确解读建议对照原 PDF p.15–20。
- 图号-页码对照：Fig.1/2 → p.15，Fig.3 → p.16，Fig.4 → p.17，Fig.5 → p.18，Fig.6/7 → p.19，Fig.8 → p.20（与 figure_map.json 一致）。

## 7. 其他说明

- 分页采用 PDF 原始页码（raw_text.txt 中 "PAGE N" 标记），"Source:" 中的 p.X 与之一一对应。跨页段落（如 S004、S007、S017、S024、S027）标为起始页，如 "p.2–3"。
- 2.2 节"AA-2G 包封效率预计接近 100%"为作者推断（基于均一溶液共纺），非实测值；正文未给出 AA-2G 具体负载量（mg/g 或 wt%）。
- 正文 2.5.1 写明用 SIS 膜与 SIS/F127-DA 微纤维测血小板粘附，而结果 3.4 节对照为 SIS 膜 vs 静电纺纤维——方法/结果对应关系符合原文，阅读时留意。
- 统计口径：正文仅说明 P ≤ 0.05、Origin 软件、Bonferroni 事后检验，各图未标注误差棒来源与显著性星号。
- 图卡放置位置：按"首次实质提及"原则插在正文对应段落后（F001 在 S021 后 … F008 在 S029 后），未复制 PDF 的图形页布局。
