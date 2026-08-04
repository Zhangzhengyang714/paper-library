# 翻译说明（Translation Notes）

本文档记录论文《Surface Patterning of Self-healing P(MMA/nBA) Copolymer for Dynamic Control Cell Behaviors》（Chinese J. Polym. Sci., 2020, DOI: 10.1007/s10118-020-2382-1）双语精读中的术语决策、低置信度/跳过内容与存疑图表。

## 1. 覆盖范围

- 已翻译：摘要、关键词、引言、实验方法、结果与讨论、结论、电子补充信息、致谢全部实质段落（S001–S025）。
- 已跳过（S 编号外，不产生翻译块）：
  - 参考文献列表（p.7–8，期刊引文格式样板文字，无翻译价值）。
  - 期刊样板文字：题名页版权行、引用格式行（"Citation: Liu, S. S. et al. ..."）、页眉页脚（"Liu, S. S. et al. / Chinese J. Polym. Sci."、DOI 链接重复行）。
  - 图 2 谱图内的轴标碎片（Chemical shift (ppm)、结构式标注 m/n、峰标注 a–e）与图 5 中的数字碎片（9.54 μm、10.1 μm、9.59 μm 等）——属图表内部文字，已并入图注翻译与 Reading note。

## 2. 跨页段落的页码归属

个别段落跨页排版（S004: p.1→2；S011: p.2→3；S017: p.3→4；S019: p.4→5；S021: p.5→6；S022: p.6→7）。source_map.json 中这些块的 `page` 取段落起始页，以保持"一段一锚"的稳定性。

## 3. 术语决策

| 术语 | 决策 |
|---|---|
| self-healing | 统一译为"自修复"（"自修复聚合物""自修复性能"），全文一致 |
| surface reconstruction | "表面重构" |
| chain recovery | "链回复"（分子链恢复初始构象） |
| cell adhesion | "细胞黏附"（采用"黏"字，与中文生物医用高分子文献惯例一致） |
| cell spreading | "细胞铺展" |
| groove / hole / connecting bar | "沟槽 / 孔 / 连接筋"（图案结构单元） |
| copper grid | "铜网"（原文 Experimental 部分写作 "copper grinds"，疑为 "copper grids" 笔误，原文本保留、未改正，翻译时按"铜网"处理） |
| REMA | "刃天青微量滴定法"（resazurin microtiter assay）；resazurin 译为"刃天青" |
| FESEM / POM / CLSM | 场发射扫描电子显微镜 / 偏光显微镜 / 共聚焦激光扫描显微镜 |
| 1H-NMR | 中文中以"¹H-NMR"呈现（原文提取丢失上标 1） |
| key-and-lock interchain junctions | 链间"钥匙-锁"结合点 |
| van der Waals (vdW) forces | 范德华力（vdW） |

## 4. 低置信度 / 保留原文的小问题

- 原文多处轻微语法瑕疵（"a Instron""This results agree""for Dynamic Control Cell Behaviors"标题缺介词），翻译时忠实译义，未在中文中刻意纠错，均在 paper.md「阅读提示」中标注。
- 原文 "mechanic environment" 与 "mechanical environment" 混用，翻译统一按"力学环境"处理，原文本保留原样。
- "1 × 10^5 cells/mL""5 × 10^4 cells/mL"（原文上标在文本提取中丢失）：中文以行内数学 `$1 \times 10^{5}$`、`$5 \times 10^{4}$` 呈现，数值未改动。

## 5. 存疑图表（approximate）

- **fig2.png（图 2，¹H-NMR 谱）**：由矢量法裁剪，裁切边界紧凑，可能不包含整页图形元素；谱峰与结构式标注是否完整无法在文本层确认。请以 PDF 原图为准。
- **fig5.png（图 5，表面重构轮廓曲线）**：图幅较高（934×1079），为整页较高区域裁切，可能包含少量邻近正文/图注文本，存在"近似裁切"。
- **fig7.png（图 7，细胞共聚焦图像）**：图幅较高（1003×1251），同上，可能包含少量邻近文本，存在"近似裁切"。
- 其余图 1、3、4、6 为普通图像区域裁切，未发现明显邻近文本混入。

## 6. 图与正文对应关系

| 图卡 | 图像文件 | 图注页码 | 首次实质提及 |
|---|---|---|---|
| F001 | assets/fig1.png | p.3 C001 | p.3 S015 |
| F002 | assets/fig2.png | p.4 C002 | p.3 S016 |
| F003 | assets/fig3.png | p.4 C003 | p.3 S017 |
| F004 | assets/fig4.png | p.5 C004 | p.4 S018 |
| F005 | assets/fig5.png | p.5 C005 | p.4 S019 |
| F006 | assets/fig6.png | p.6 C006 | p.5 S021 |
| F007 | assets/fig7.png | p.6 C007 | p.6 S022 |

## 7. 说明

本论文正文不含独立编号的显示公式（display equation），故未生成 E 锚点与公式索引。文中出现的行内数学仅为细胞密度数值。
