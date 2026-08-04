# 翻译与处理说明 / Translation Notes

论文：*Thermal and Reactive Oxygen Species Dual-Responsive OEGylated Polysulfides with Oxidation-Tunable Lower Critical Solution Temperatures*
作者：Runhai Chen, Zehong Xiang, Yu Xia, Zhifang Ma, Qiang Shi*, Shing-Chung Wong, Jinghua Yin
期刊：Macromolecular Rapid Communications, 2020, 2000206 (Wiley)
DOI：10.1002/marc.202000206

## 1. 覆盖范围与跳过内容

- **已完整翻译**：摘要、引言全部段落、结果与讨论全部段落（合成/表征、LCST 行为、氧化响应、¹H NMR 氧化动力学、红细胞老化模型、结论）、致谢、利益冲突声明、关键词、全部图注与表注。
- **按规则跳过**（属于期刊样板文字，与科学内容无关）：
  - 页眉页脚（"© 2020 WILEY-VCH…"、"www.mrc-journal.de"、"Macromol. Rapid Commun. 2020, 2000206"）。
  - "Received: April 16, 2020 / Revised: May 10, 2020 / Published online:" 收稿信息。
  - 参考文献列表 [1]–[54]（第 6–7 页），仅供追溯引用编号，未逐条翻译。
  - ORCID 说明行。
- 原文无显式小节标题（Communication 版式连续正文），paper.md 中按内容流加了阅读分组标题，段序与原文一致，不影响忠实性。

## 2. 术语决策（术语表已锁定）

- **polysulfide → 聚硫醚**：本文指主链含硫醚（thioether）键的聚（丙烯硫醚）类聚合物，与无机多硫化物区分。按课题组既有用法统一（PPS-OEG → 聚硫醚）。
- **OEG → 低聚乙二醇**（oligo(ethylene glycol)）；**OEGylated → OEG 化的**。
- **LCST → 低临界溶解温度**；首次展开后统一用 LCST。区分 **LCST_H**（去离子水中，以 1 K/min 升温测得）与 **LCST_P**（PBS 中）。
- **episulfide → 环硫化物**，**thiirane → 硫杂环丙烷**（二者同指三员环含硫单体，本文单体 ME2MT/ME3MT 为 thiirane）。
- **ROS → 活性氧**（reactive oxygen species）。
- **sulfur (II) → 硫（II）**（二价硫）；sulfide/sulfoxide/sulfone → 硫醚/亚砜/砜。
- **RBCs → 红细胞**；hemolysis → 溶血（率）；mechanical fragility index → 机械脆性指数。
- 化学单体名称（ME2MO、ME3MO、ME2MT、ME3MT 及 IUPAC 系统名）保留英文原文，中文译名给出一般化学名（环氧乙烷/硫杂环丙烷衍生物）。
- 统一 Unicode 化学式书写：H₂O₂、¹H NMR、¹³C NMR、D₂O、10⁻³ m、mg mL⁻¹、µm、°C、Ar₂。仅排版差异，未改变数值/单位。

## 3. 低置信度 / 存疑内容

- **p.4 原文 "LCSPH"**：正文称去离子水中的 LCST 为 "LCSPH"，但表注及他处均为 "LCSTH"，判定为作者笔误。译文保留原文写法并在 paper.md 加译注。**低置信度（术语），语义已确认。**
- **37 与 37.5 °C 不一致**：Figure 2 图注写氧化实验在 "37 °C"，正文 S011 写 "37.5 °C"。两处均如实保留，阅读提示中说明。
- **Figure 2 图注 H₂O₂ 浓度**：图注写 "1%, 2%, and 3% H₂O₂"，正文写 "When oxidized by 2% H₂O₂"，一致；但正文"2 mg mL⁻¹"与图注"2.0 mg mL⁻¹"书写不统一，未改动。
- **Scheme 1 裁剪为 approximate**：fig1–fig4 使用既有的 figure_map.json 裁剪（bbox 与尺寸核对一致）；Scheme 1 为本会话据第 2 页版面（图注在 y≈342–381，图在 y≈56–339）自行圈框裁剪，未做像素级目视核对，标注为 approximate。**所有 5 张图均未能在本会话中进行目视内容核对**（本环境模型无图像输入能力），Reading note 均依据图注与正文撰写，建议用户对照 PDF 目视确认。

## 4. 无 display equation 说明

本文正文不含任何显式数学公式（display equation）；化学结构以 Scheme 1 图形呈现，单体以系统命名出现。因此 paper.md 不含 E001 等公式锚点，source_map.json 的 equations 数组为空，不触发公式索引要求。

## 5. 图表卡

- 图卡数：5（F001 = Figure 1 → assets/fig1.png；F002 = Figure 2 → assets/fig2.png；F003 = Figure 3 → assets/fig3.png；F004 = Figure 4 → assets/fig4.png；F005 = Scheme 1 → assets/scheme1.png）。
- 表卡数：1（T001 = Table 1，含 4 行数据，行块 T001R1–T001R4）。
- 放置策略：按"首次实质提及"就近放置（Scheme 1 在 S006 后、Fig.1 在 S009 后、Table 1 在 S007 后、Fig.2 在 S011 后、Fig.3 在 S013 后、Fig.4 在 S015 后）。

## 6. 校验

已运行 `python validate_reader_math.py paper.md --source-map source_map.json`（在论文文件夹内），结果见最终回报；所有 FAIL 均已修复。
