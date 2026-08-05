# 翻译与制作说明 · Translation Notes

论文：*Structural and Functional Profiling of Water-Extracted Polypeptides from Periplaneta americana: A Multifunctional Cosmetic Bioactive Agent with Antioxidative and Anti-Inflammatory Properties*（*Molecules* 2025, 30, 2901）

本文件记录本次精读制作中的术语决策、跳过内容、不确定项与图片裁剪标注。

---

## 1. 未纳入正文的内容（按任务要求跳过）

以下内容一律**不**出现在 `paper.md` 正文中，仅在 source_map/paper 元数据中提及：

- **参考文献列表**（p.21–23，Ref. 1–36）：属可检索的出版物元数据，不属于论文论证正文。
- **页眉页脚**：`Molecules 2025, 30, 2901`、`Page x of 23`。
- **编辑信息**：Academic Editor: Simona Collina。
- **时间线**：Received 18 June 2025 / Revised 2 July 2025 / Accepted 4 July 2025 / Published 9 July 2025（已放入 paper.md 元数据表）。
- **引用信息与版权**：Citation、Copyright、CC BY 许可声明、Disclaimer/Publisher's Note。
- **补充材料、作者贡献、基金（ZR2022MC153）、伦理声明、数据可用性、利益冲突声明**（p.21）：均属标准声明，不纳入对照正文；伦理批准号 SWS20221109 在方法 4.8（S041）正文中已保留。

---

## 2. 术语决策（Terminology Ledger 摘要）

| 术语 | 统一译名/处理 | 说明 |
|---|---|---|
| *Periplaneta americana* | 美洲大蠊（首次出现即注明"俗称美洲蟑螂"） | 物种学名保留英文斜体 |
| PAE | 美洲大蠊提取物 | Periplaneta americana extract |
| PAP | 美洲大蠊多肽 | 仅图 1 图注用 |
| HaCaT / RAW264.7 | 保留英文 | 细胞系名保留英文；正文另见笔误 "RAW246.7" 已加注释 |
| CAM | 鸡胚绒毛尿囊膜 | chick chorioallantoic membrane |
| DCFH-DA | 2′,7′-二氯二氢荧光素二乙酸酯 | 探针全称译出、缩写保留 |
| EdU / CCK-8 / BCA / ELISA | 保留英文缩写 | 试剂/方法缩写惯例不译 |
| Wnt/β-catenin | 保留英文 | 信号通路名 |
| TNF-α / IL-6 / IL-1β | 肿瘤坏死因子-α / 白细胞介素-6 / 白细胞介素-1β | 首次全称+缩写 |
| monosaccharide 等化学名词 | 单糖/多糖/酚类/黄酮类 | 采用标准中文名 |
| D-(+)-galactose 等单糖 | D-(+)-半乳糖、D-葡萄糖、D-(+)-甘露糖等 | 中文名+保留化学式写法 |

**重要：PA 一词的双义**。正文中 "PA" 既指物种（*Periplaneta americana*），也指其粉末/提取物（如 "1 mg/mL of PA powder"、"PA solutions"）。译文中统一按语境分别处理为"美洲大蠊（粉末/提取物）"，并在术语表中说明。

---

## 3. 不确定项与源文疑点（原文即有的错误/瑕疵，翻译时照实处理并加注）

1. **S001 摘要单位换算**：摘要称多肽得率 "3.53 ± 0.01 mg/g"，正文 S011 与 S027 同时给出 "3.53 ± 0.01 µg/mL"（提取液浓度）与"1 mg/mL 粉末"（制备浓度）。二者单位换算关系在原文中未交代清楚，译文按原文照译并保持数值不变。
2. **S008 语句不完整**："...have historically been used for tissue despite the promising potential..." 在原文中句子残缺（疑缺失文字）。译文加 `[原文此处语句不完整]` 标注。
3. **S013 "PAAP groups"**：疑为 "PAE groups" 之误（正文其他处均用 PAE），照译并加注。
4. **S014 / S016 "RAW246.7"**：两处将 RAW264.7 误写为 RAW246.7，照译并加注。
5. **S016 "Polyphenolic Acetate Extract (PAE)"**：源文将 PAE 错误展开为 "Polyphenolic Acetate Extract"，应为本论文全文一致的 *Periplaneta americana extract*，照译并加注。
6. **S019 结论限定**：作者自承未做 qPCR/Western blot 直接分子验证；此为重要限定，译文保留并强调。
7. **S026 括号不匹配**："Enzymes including Trypsin (Jiangsu Bomeda Life Science Co., Ltd. (Suzhou, China)." 缺右括号，加注。
8. **S031 "0.1 g of ethanol"** 与 "quality fraction"：前者疑为 "0.1 mL"，后者疑为 "quantity fraction"，均照译并加注。
9. **S035 "Wt is the scratch test to investigate..."**：原文句意残缺，译文以"Wt 为……[原文语焉不详]"处理。
10. **S039 "mean soil standard deviation"**：源文 "soil" 疑为 "±" 的排版/OCR 误读，译文按 "mean ± SD" 处理并加注。
11. **S039 浓度不一致**：正文实验最终浓度写 1/10 mg/mL，而图 6、表 1 用 100/500 µg/mL，加注说明。
12. **S040 标题与内容不符**：小节标题写 "LDH, CAT, MAD, and SOD"，正文只描述 CAT/MDA/SOD，LDH 未提及、"MAD" 疑为 MDA，加注。
13. **S042 段落重复**：源文该段后半几乎与前半逐字重复，属源文冗余；译文照实翻译并加注。
14. **T002 引物序列相同**：Wnt10b 与 β-catenin 的上下游引物序列在源文中完全相同，疑为源文错误（二者应不同）；在表卡 Reading note 中注明。
15. **Fig. 1 正文/图注面板错位**：正文 S011 称 "Figure 1A=TIC、1B=分子量、1C=多肽类型"，图注 C001 则写 "1A=分子量、1B=类型、1C=TIC"，二者不一致；在图卡 Reading note 中注明。
16. **Fig. 7 图注通道标注反常**：图注写"蓝=ROS、绿=核"，与常规"绿=ROS"相反，疑为图注笔误；在 Reading note 中注明。
17. **Fig. 9 浓度档位**：方法 S042 称 CAM 实验组为 100 µg/mL、1 mg/mL、10 mg/mL 三档，图 9 仅展示 1 与 10 mg/mL 两档；在 Reading note 中注明。
18. **统计方法描述不一致**：方法 4.7.2（S039）称用 SPSS 19.0，4.10（S045）称用 Prism 8；两处均照译并在阅读提示中点评。
19. **"抗菌"证据缺失**：摘要与结论（S046）均称 PAE 具 "antibacterial" 特性，但正文结果部分无任何抗菌实验数据；在阅读提示中点评。

---

## 4. 图片裁剪标注（figure_map.json 与资产修复）

- 原始 `figure_map.json` 存在明显裁剪错误，本次已用 PDF 重裁并覆盖以下文件（重裁依据：pdfplumber 从 PDF 提取的紧密图像包围盒）：
  - **fig2.png**（原为整页宽度裁剪，同时包含图 2 与图 3；现仅含图 2，p.6, bbox [164, 74, 359, 355]）。
  - **fig5.png**（原裁剪横跨图 5+图 6 两图；现仅含图 5 的 EdU 荧光图，p.8, bbox [93, 131, 504, 362]）。
  - **fig6.png**（原为 fig5 的逐字节复制品（MD5 完全相同），属裁剪脚本 bug；现重裁为图 6 的 RAW264.7 柱状图，p.8, bbox [163, 398, 493, 677]）。
  - **fig9.png**（原裁剪横跨图 9+图 10；现仅含图 9 的 CAM 照片，p.12, bbox [108, 70, 482, 265]）。
- 未改动的图（fig1、fig3、fig4、fig7、fig8、fig10、fig11）经核对与 PDF 中对应图像包围盒一致，予以保留。
- 全部图卡中的 bbox 已按"已修正"后的真实包围盒写入 `source_map.json` 的 figures 数组。
- 因本文图像无法在本环境中直接目视，图像内容判定依据：(a) pdfplumber 提取的图像包围盒位置与数量；(b) 像素色彩统计（如荧光图含大量近黑背景、柱状图为白底）；(c) 与图注、正文描述的语义对应。裁剪均为**紧密包围盒 ±3pt 边距**，置信度高。

## 5. 公式处理

- **E001（Eq. 1）**：透明质酸酶抑制率公式，结构清晰，置信度 **high**，直接 LaTeX 渲染；`assets/equations/E001.png` 已裁出备查。
- **E002（Eq. 2）**：细胞活性公式。原文排版为四行分式，OCR 提取可能丢失减号；逻辑上疑为 $(A_1-A_{\mathrm{blank}})/(A_{\mathrm{control}}-A_{\mathrm{blank}})\times100$，但按提取文本原样转写为分式形式，置信度 **low**，以 `assets/equations/E002.png` 原图为准。
- **E003（Eq. 3）**：划痕愈合率公式，置信度 **high**。
- **E004（Eq. 4）**：创面收缩率公式。提取文本为 "(S0−Sn)×100"，疑缺失 "/S0" 归一化项（惯例应为 $(S_0-S_n)/S_0\times100$）；按提取文本转写并注明，置信度 **low**，以 `assets/equations/E004.png` 原图为准。
- 四张公式原图（`assets/equations/E00*.png`）均从 PDF 300 dpi 渲染裁剪，经像素墨迹检测确认含有公式内容。

## 6. 其他制作说明

- 原文为英文；`paper.md` 中 "**Original:**" 与 "**中文:**" 均保留段落结构，未改写为条目式。
- 页码索引按 raw_text.txt 的 `===== PAGE N =====` 标记建立；S 块跨页时取其起始页标注（如 S003 标 p.1–2）。
- 细胞系/蛋白/通路/试剂缩写按惯例保留英文；化学式（如 CO2、H2O、CaCl2、AlCl3、Na2CO3、K2SO4）保持原样。
- 参考文献编号 [1]–[36] 均在译文中原位保留。
- `build_source_map.py` 为生成 `source_map.json` 的临时脚本，可删除（无功能依赖）。
