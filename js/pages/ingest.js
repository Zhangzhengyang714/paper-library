/* ===== 自动精读引擎：上传的 PDF → 双语精读 =====
   流程：pdf.js 提取全文 → 按段落切分 → LLM 逐块双语翻译 → 组装成论文对象存入本机
   依赖：需在「设置」配置大模型 API；上传时已存 PDF blob。
*/
window.Ingest = (function () {
  "use strict";

  async function run(item, progress) {
    if (!window.LLM || !window.LLM.hasConfig()) {
      throw new Error("请先在「设置」配置大模型 API 后再精读");
    }
    progress("准备解析 PDF…");
    const buf = await item.blob.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: buf }).promise;

    progress("提取全文（" + doc.numPages + " 页）…");
    const paras = await extractParagraphs(doc);

    progress("生成论文元信息…");
    const meta = await extractMeta(paras, item);

    progress("逐段翻译中（可能需 1-3 分钟）…");
    const blocks = await translateAll(paras, progress);

    const reader = buildPaper(meta, blocks, doc.numPages);
    // 覆盖更新：保留 blob 等原字段
    await UpStore.add({
      id: item.id, name: item.name, size: item.size, pages: item.pages,
      thumb: item.thumb, blob: item.blob, ts: item.ts,
      status: "已精读", reader: reader,
    });
    progress("✓ 精读完成，共 " + blocks.length + " 段双语。");
    return reader;
  }

  // ---------- 文本提取（按 y 排序 + 双栏识别） ----------
  async function extractParagraphs(doc) {
    const paras = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const w = page.getViewport({ scale: 1 }).width;
      const tc = await page.getTextContent();
      const lines = toLines(tc.items);
      if (!lines.length) continue;

      // 双栏识别：左栏/右栏 各占一列
      const left = lines.filter(l => l.x < w * 0.55);
      const right = lines.filter(l => l.x >= w * 0.55);
      const cols = (left.length >= 3 && right.length >= 3) ? [left, right] : [lines];

      for (const col of cols) {
        col.sort((a, b) => a.y - b.y);   // 阅读顺序：y 小在上
        const gaps = [];
        for (let i = 1; i < col.length; i++) gaps.push(col[i].y - col[i - 1].y);
        gaps.sort((a, b) => a - b);
        const lineH = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 14;
        const threshold = Math.max(10, lineH * 1.5);
        let buf = [], prev = null;
        for (const ln of col) {
          if (prev !== null && ln.y - prev > threshold) { pushPara(paras, buf, p); buf = []; }
          buf.push(ln.text);
          prev = ln.y;
        }
        if (buf.length) pushPara(paras, buf, p);
      }
    }
    if (!paras.length) throw new Error("未能从 PDF 提取到文本（可能是扫描件，暂不支持 OCR）");
    return paras;
  }

  function toLines(items) {
    const lines = [];
    let cur = null, curY = null;
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4];
      if (cur === null || Math.abs(y - curY) > 2.5) {
        if (cur) lines.push(cur);
        cur = { y: y, x: x, items: [{ x, s: it.str }] };
        curY = y;
      } else {
        cur.items.push({ x, s: it.str });
      }
    }
    if (cur) lines.push(cur);
    return lines.map(l => ({
      y: l.y, x: l.x,
      text: l.items.sort((a, b) => a.x - b.x).map(i => i.s).join(" "),
    })).filter(l => l.text.trim().length > 0);
  }

  function pushPara(paras, buf, page) {
    const text = buf.join(" ").replace(/\s+/g, " ").trim();
    if (text.length > 15) paras.push({ page, text });
  }

  // ---------- 元信息（标题等） ----------
  async function extractMeta(paras, item) {
    let title = "";
    // 标题通常是前几段里最短、且不像摘要/版权行
    const cands = paras.slice(0, 6).filter(pa => {
      const t = pa.text;
      return t.length >= 6 && t.length < 200 && !/doi|abstract|©|http|received|journal|manuscript/i.test(t);
    });
    if (cands.length) {
      cands.sort((a, b) => a.text.length - b.text.length);
      title = cands[0].text;
    }
    if (!title) title = (paras[0] && paras[0].text.slice(0, 100)) || item.name.replace(/\.pdf$/i, "");
    return { title: title.trim().slice(0, 120), year: (item.name.match(/20\d\d/) || [null])[0] };
  }

  // ---------- LLM 逐块翻译 ----------
  async function translateAll(paras, progress) {
    const blocks = [];
    const chunkSize = Math.min(6, Math.max(2, Math.floor(2800 / 80))); // ~2800 字符一批
    for (let i = 0; i < paras.length; i += chunkSize) {
      const chunk = paras.slice(i, i + chunkSize);
      progress("翻译进度 " + Math.round((i / paras.length) * 100) + "%（" + i + "/" + paras.length + " 段）…");
      const itemBlocks = await translateChunk(chunk);
      for (const b of itemBlocks) blocks.push(b);
    }
    return blocks;
  }

  async function translateChunk(chunk) {
    const system = [
      "你是一位学术翻译专家。将输入文本按段落逐段翻译成中文。",
      "要求：段落顺序与原输入完全一致，不得合并或省略任何一段；保留数字、单位、化学式、引文编号；只输出一个合法 JSON 对象。",
      '输出格式：{"blocks":[{"original":"第1段原文","translation":"第1段译文"},{"original":"第2段原文","translation":"第2段译文"}]}',
    ].join("\n");
    const user = chunk.map(b => b.text).join("\n\n----\n\n");
    const content = await window.LLM.chat(
      [{ role: "system", content: system }, { role: "user", content: user }],
      { json: true, temperature: 0.2, max_tokens: Math.max(2000, Math.ceil(user.length * 3)) }
    );
    let data;
    try { data = JSON.parse(content); } catch (e) { throw new Error("翻译返回无法解析：" + content.slice(0, 80)); }
    const arr = (data && data.blocks) || [];
    return arr.map((b, idx) => {
      const orig = chunk[idx] || {};
      return {
        id: "S" + String(blocksSeq++).padStart(3, "0"),
        type: "paragraph", page: orig.page || 1,
        original: b.original || "", zh: b.translation || "",
        section: "正文",
      };
    });
  }
  let blocksSeq = 1;

  // ---------- 组装论文对象 ----------
  function buildPaper(meta, blocks, pages) {
    const first = (blocks[0] && (blocks[0].original + " " + blocks[0].zh)) || "";
    return {
      id: "upload-" + Date.now(),
      title: meta.title || "（未命名上传文献）",
      venue: "本地上传", year: meta.year ? parseInt(meta.year, 10) : null,
      authors: "", corresponding: "", direction: "本地上传", tags: [],
      pages: pages, abstract: (blocks[0] && blocks[0].original) || "",
      blocks: blocks, figures: [], glossary: [], reading_notes: [],
      insight: { innovation: [], directions: [], critical: [] },
      journal_meta: {}, markdown: "", uploaded: true, abstract_en: first.slice(0, 200),
    };
  }

  return { run };
})();
