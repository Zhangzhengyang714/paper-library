# 翻译笔记 / Translation Notes

论文：Controlled Lecithin Release from a Hierarchical Architecture on Blood-Contacting Surface to Reduce Hemolysis of Stored Red Blood Cells
ACS Appl. Mater. Interfaces, 2014, 6, 9808−9814, DOI: 10.1021/am502241v

本文件记录术语决策、OCR 修正、低置信度/跳过内容以及存疑图片，供复核。

---

## 1. 术语决策（Terminology Decisions）

核心术语全文统一如下（与 paper.md 术语表一致）：

| 术语 | 决策 |
|---|---|
| hemolysis / hemolysis ratio (HR) | 溶血 / 溶血率。全文一致用"溶血"，未用"破裂/溶解"混译。 |
| lecithin (= L-alpha-lecithin) | 卵磷脂。首次出现处保留英文"L-α-卵磷脂"。 |
| hierarchical architecture | 层级结构（三维层级结构）。未译作"分级结构/等级结构"。 |
| SEBS | 苯乙烯-(乙烯-co-丁烯)-苯乙烯弹性体（保留 SEBS 简写）。 |
| PEO | 聚环氧乙烷（poly(ethylene oxide)）。中文文献中亦有"聚氧化乙烯"译法，此处取"聚环氧乙烷"。 |
| PEGMEMA / P(PEGMEMA) | 乙二醇甲醚甲基丙烯酸酯（单体）/ 聚（乙二醇甲醚甲基丙烯酸酯）（聚合物）。PEGMEMA=聚乙二醇甲醚甲基丙烯酸酯（原文 full name 为 poly(ethylene glycol) methyl ether methacrylate）。 |
| electrospinning / electrospun | 静电纺丝 / 电纺（静电纺丝）。 |
| blood-contacting surface | 血液接触表面。 |
| antihemolysis | 抗溶血。 |
| RBC storage / preservation | 红细胞储存 / 保存（两者在文中近义，均保留"储存/保存"）。 |
| biconcave disc / discocyte | 双凹盘 / 双凹盘状红细胞。 |
| echinocyte / spheroechinocyte | 棘红细胞 / 球形棘红细胞。 |
| membrane flexibility | 膜柔韧性（不用"灵活性"）。 |
| mechanical/oxidative damage | 机械损伤 / 氧化损伤。 |
| lipid loss | 脂质流失。 |
| saline adenosine glucose mannitol | 盐水-腺嘌呤-葡萄糖-甘露醇（SAGM）。 |
| "electrospun SEBS" | 电纺 SEBS（保留引号，表示作者定义的简称）。 |

作者中文姓名处理：Qiang Shi（石强，已知）、其余作者未擅译中文名，均保留拼音/英文原样（樊群富、叶玮、徐晓东、尹静华为拼音转写，仅作参考；如需准确中文字请对照中文数据库）。"Peking Ruichen Chemical"保留英文名，未擅译。

## 2. OCR / 提取文本修正（Corrections Applied）

原文提取文本中存在少量 OCR 拼写错误，已在 paper.md 的 **Original** 与 **中文** 中按语义修正，并在此留档：

| 提取文本（raw_text.txt） | 修正为 | 位置 |
|---|---|---|
| hemocopatibility | hemocompatibility | 引言（S007） |
| nonoimmunogenicity | nonimmunogenicity | 引言（S007） |
| hydorphilic | hydrophilic | 3.1（S019） |
| temerature | temperature | 3.2（S023） |
| elestrospun | electrospun | 3.3（S026） |
| bioconcave | biconcave | 3.3（S026） |
| "C O"（C 与 O 之间特殊字符丢失） | C=O | 3.1（S020） |
| ﬁ/fl 连字（U+FB01 等） | 归一化为 fi/fl | 全文 |

另：原文固有笔误未改，仅按语义理解翻译，例如 "paves new way"（缺冠词，S003）、"reductive deformability"（应为 reduced deformability，S007）、"Nonoimmunogenicity"已如上处理。

## 3. 低置信度 / 跳过内容

- **参考文献列表（References，p.6–7）**：按任务要求跳过，未逐条翻译（期刊样板文字）。如需引用信息请见原文 PDF。paper.md 中 S032 之后以引用块形式注明。
- **S026 "confirms the slight oxidation"**：原文表述有歧义，直译"证实了轻微氧化"含混；本文意译为"证实了保存红细胞膜仅发生轻微氧化"，属低置信度/解释性翻译，请复核。
- **作者中文名**：Qunfu Fan / Wei Ye / Xiaodong Xu / Jinghua Yin 的中文字未假定（拼音为近似音译），low confidence。
- **S002 单位地址**：已按英文直译；"Superlight Materials"译"超轻材料"。
- 出版社页眉页脚（ACS Applied Materials & Interfaces / Research Article / 页码 9808–9814 等）为样板文字，未纳入正文块，未单独翻译。

## 4. 方程处理（Equation）

- 全文唯一显示方程：溶血率公式，Eq. (1)，位于 p.3。
  HR(%) = (OD_test − OD_neg) / (OD_pos − OD_neg) × 100
- OCR 将公式拆为逐行碎片（= − − × HR(%) OD OD OD OD 100 test neg pos neg），已按排版语义重建为规范 LaTeX（E001），confidence: high（公式形式标准、与常见溶血率定义一致）。
- paper.md 中 E001 渲染于 $$...$$ 内，含 `<a id="E001"></a>` 锚点；source_map.json 有对应 equation 条目。
- 显示方程少于 3 个，故未添加公式索引（校验脚本要求 ≥3 才需索引）。

## 5. 图片（Figures）处理与存疑说明

全部 7 张图均已裁剪（assets/fig1.png – fig7.png），图卡 F001–F007 均指向实际存在的文件，并附 Original caption / 中文图注 / Reading note。

- **fig1.png（F001）**：bbox [54,41,570,349] p.2，正常。
- **fig2.png（F002）**：bbox [54,41,570,328] p.3，正常。
- **fig3.png（F003）**：bbox [54,41,570,335] p.4，正常。
- **fig4.png（F004）**：bbox [54,41,570,548] p.4，裁剪区较高（1033×1014 px），可能包含图注或栏目边缘内容；**approximate**（未逐像素核对版面）。图卡 Reading note 已标注。
- **fig5.png（F005）**：bbox [54,50,570,298] p.5，正常。
- **fig6.png（F006）**：bbox [54,414,306,585] p.5，裁剪区较小（505×343 px），疑为柱状图局部数据区；**approximate**（未逐像素核对版面）。图卡 Reading note 已标注。
- **fig7.png（F007）**：bbox [54,41,570,283] p.5，正常。

说明：图卡按"正文首次实质提及"附近放置；图 5 与图 6 均在 S025 中提及，故两图卡依次置于 S025 之后；图 1 图注物理位置在 2.3 节（p.2），故图卡置于 S012 之后，并在 3.1 节（S019）再次引用处回链。

## 6. 校验（Validation）

已运行：
`python "C:\Users\15363\.claude\skills\nature-reader\scripts\validate_reader_math.py" "paper.md" --source-map "source_map.json"`

结果见回报（应无 FAIL）。未启用 --strict（WARN 级提示不作为失败处理）。

## 7. 遗留不确定点（Open Items）

1. 作者中文名与 Peking Ruichen Chemical 中文名未确认。
2. fig4 / fig6 裁剪边界为 approximate。
3. S026 "confirm the slight oxidation" 意译。
4. 体内抗溶血效果仅为展望，全文无体内数据（非翻译问题，属论文本身局限）。
