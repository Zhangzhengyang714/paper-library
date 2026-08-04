# Translation Notes — 18_Smart_Core_Sheath_Nanofiber_2016

记录本精读读本制作过程中的术语决策、跳过内容、低置信度/存疑项。

## 1. 来源与处理方式

- 源 PDF：`C:\Users\15363\Desktop\高分子研究\papers\官网下载\18_Smart_Core_Sheath_Nanofiber_2016.pdf`（RSC *Nanoscale* Accepted Manuscript 版本，2015-12-15 在线发布；正式刊于 *Nanoscale*, 2016, 8, 2022–2029）。
- 文本层提取：`raw_text.txt`，含 `===== PAGE N =====` 分页标记，共 10 页（p.1–p.10）。
- 图表裁剪：`assets/fig1.png`–`fig7.png`，裁剪信息见 `figure_map.json`（pages 5–9）。
- 产出：`paper.md`（主交付物）、`source_map.json`（50 个文本/图注块 + 7 张图 + 37 条术语）、`translation_notes.md`（本文件）。

## 2. 跳过的内容（有意不译）

1. **p.1 RSC Accepted Manuscript 版权/免责声明整页**（"This is an Accepted Manuscript…"，含版权条款与引用提示行）——期刊样板文字，非论文实质内容。
2. **每页页眉页脚样板**（"Nanoscale / Journal Name / This journal is © The Royal Society of Chemistry 20xx / Page N of 9 / Published on… / View Article Online / DOI"）——非论文实质内容。
3. **参考文献列表**（p.9–p.10，Notes and references，文献 1–41）——按要求跳过；正文中的引文编号（1–41）已全部保留在译文对应位置。
4. 标题行、作者行在 paper.md 元数据头中给出（未逐字双语）。

## 3. 术语决策（Terminology Ledger 摘要）

- 统一"one thing one name"：PNIPAAm/PCL/NK/RBCs 等缩写不译、保留原样；首处展开后全书沿用缩写。
- "capture / release" → 「捕获 / 释放」；"adhesion" → 「粘附」（血小板、细胞、蛋白统一用"粘附"）。
- "sheath / core" → 「皮层（鞘）/ 芯层」；"core-sheath" → 「核壳结构」。
- "phase-transition temperature" → 「相转变温度」（正文 ~32 °C，即 PNIPAAm 的 LCST，但原文未写 LCST 缩写，故未引入）。
- "w/v% / wt% / v/v / vol%" 保留原文写法；"g-force" → 「g 力」。
- "echinocytes / spheroechinocytes" → 「棘红细胞 / 球形棘红细胞」（首次出现附英文）。
- 单位统一恢复为上标形式（原 PDF 提取文本丢失上标）：cm⁻¹、µL⁻¹、mL h⁻¹、mol L⁻¹、MΩ·cm。
- 数学式以行内 $...$ 呈现：$M_n$、$h\nu$、$6[N]/[C]$、$1\times10^6$、$10^4$。
- 上标剑号 †（Fig. S1† 等）在原提取文本中显示为 "+"，已按 PDF 实际内容恢复为 †。

## 4. 原文疑似笔误（已照译并在 paper.md 中文处以括号注明）

1. **S022**：正文 "(2.7)" 指代"purified RBC capture and release"应为 2.6 节，原文写 2.7。
2. **S031**：正文 "NK release profiles from **PCL/PNIPAAm/PCL** nanofibers" 中 "PCL/PNIPAAm/PCL" 疑为 "PCL/PNIPAAm/NK" 之误（本节讨论对象为含 NK 纤维）。
3. **S036**："**PCL/PNIPAA/NK** core-sheath nanofibers" 中 "PNIPAA" 疑为 "PNIPAAm" 之误。
4. **C004（图 4 图注）**：写 "37 °C and 20 °C"，而方法（S016）与正文（S031）均为 25 °C/37 °C——温度数值不一致（未擅自改图注，仅加注提醒）。

## 5. 裁剪质量存疑的图（标注 approximate）

当前运行模型无法直接预览图片（Read 返回 Unsupported Image），因此所有图的裁剪质量**未能逐一目视核验**，一律按 **approximate** 处理，凭 `figure_map.json` 元数据与图注文字推断内容：

- **fig1.png / fig2.png**：bbox 纵坐标自 y=0 起（[15,0,597,579] / [15,0,597,568]），可能把该页顶部期刊页眉（"ARTICLE / Journal Name / 4 | J. Name."）一并裁入，而非严格的图形最小外接矩形。
- **fig3–fig7.png**：bbox 同样自 y=0 起，存在包含页眉的相同风险。
- 图内文字（刻度、面板标注 a/b/c/d、SEM/TEM 标尺）无法目视核对，Reading note 依据正文论述撰写。
- 建议：如需发布用途，请人工打开 assets/figN.png 复核裁剪边界与内容完整性。

## 6. 翻译置信度

- 全部正文块（S001–S043）与图注块（C001–C007）提取自可选文本 PDF，无 OCR，**confidence = high**（源文本层面）。
- 低置信度仅存在于**图像裁剪边界**（见上），已在 paper.md 图卡与本文标注 approximate，不影响文字翻译。

## 7. 其他说明

- `source_map.json` 的 `blocks[].bbox` 对正文块设为零向量（非图块，无几何需求）；图块的 bbox 取自 `figure_map.json`。
- `paper.md` 无 display equation，`source_map.json` 的 `equations: []`；全部数学表达为行内 $...$。
- 校验命令（在论文文件夹内相对路径运行）：
  `python "C:\Users\15363\.claude\skills\nature-reader\scripts\validate_reader_math.py" "paper.md" --source-map "source_map.json"`
