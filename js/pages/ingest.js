/* ===== 自动精读引擎（完整论文加工） =====
   流程：pdf.js 提取全文 → 元信息（标题/作者/期刊/DOI/摘要/关键词）→ 期刊水平（IF/分区）
         → 编号对齐逐段双语翻译（含章节识别）→ 术语表 → 阅读提示/创新点 → 组装
   全局后台任务：切换页面不中断，悬浮进度条。
*/
window.Ingest = (function () {
  "use strict";
  const A = window.App;
  const jobs = {};
  let indEl = null;
  let blocksSeq = 1;

  /* ================= 全局任务管理器 ================= */
  function start(item) {
    const id = item.id;
    if (jobs[id] && jobs[id].status === "running") return jobs[id].promise;
    const job = { status: "running", progress: 0, name: item.name, cancelled: false };
    jobs[id] = job;
    updateIndicator();
    job.promise = run(item, (msg, pct) => { job.progress = pct != null ? pct : job.progress; updateIndicator(); })
      .then(reader => {
        job.status = "done"; job.reader = reader; updateIndicator(); showDone(item, reader); return reader;
      })
      .catch(e => { job.status = "failed"; job.error = e.message; updateIndicator(); throw e; });
    return job.promise;
  }
  function cancel(id) { if (jobs[id]) jobs[id].cancelled = true; }
  function getStatus(id) { return jobs[id] || null; }

  function ensureIndicator() {
    if (indEl) return indEl;
    indEl = A.el("div", { class: "ingest-bar", style: "display:none;" });
    document.body.appendChild(indEl);
    return indEl;
  }
  function updateIndicator() {
    const el = ensureIndicator();
    if (!el) return;
    const running = Object.values(jobs).filter(j => j.status === "running");
    if (!running.length) { el.style.display = "none"; return; }
    el.style.display = "flex";
    const j = running[0];
    el.innerHTML = "";
    el.appendChild(A.el("span", { class: "ib-icon", text: "⚙️" }));
    el.appendChild(A.el("div", { class: "ib-body" }, [
      A.el("div", { class: "ib-title", text: "自动精读中：" + (j.name || "").slice(0, 40) }),
      A.el("div", { class: "ib-prog" }, [A.el("div", { class: "ib-fill", style: "width:" + Math.max(3, j.progress) + "%;" })]),
    ]));
    el.appendChild(A.el("span", { class: "ib-pct", text: j.progress + "%" }));
    const cb = A.el("button", { class: "btn sm ghost", text: "✕" });
    cb.addEventListener("click", () => { cancel(running[0].id); A.toast("已请求取消"); });
    el.appendChild(cb);
  }
  function showDone(item, reader) {
    A.toast("✓ 精读完成：" + (item.name || "").slice(0, 30));
    if (Array.isArray(window.PAPERS) && reader) window.PAPERS.push(reader);
    if (window.Ingest.onDone) { try { window.Ingest.onDone(reader); } catch (e) { } }
    setTimeout(() => {
      if (location.hash.indexOf("papers") >= 0 || location.hash.indexOf("home") >= 0) location.hash = "#/papers";
    }, 400);
  }

  /* ================= 主流程 ================= */
  async function run(item, progress) {
    if (!window.LLM || !window.LLM.hasConfig()) throw new Error("请先在「设置」配置大模型 API 后再精读");
    const job = jobs[item.id];
    const api = window.LLM.chat.bind(window.LLM);

    progress("解析 PDF…", 3);
    const buf = await item.blob.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: buf }).promise;

    progress("提取全文（" + doc.numPages + " 页）…", 10);
    const paras = await extractParagraphs(doc);
    checkCancel(job);
    const firstText = paras.slice(0, 14).map(p => p.text).join("\n").slice(0, 6500);

    progress("识别元信息（标题/作者/期刊/DOI/摘要）…", 20);
    let meta = {};
    try { meta = await extractMeta(firstText, item.name, api); } catch (e) { meta = { title: item.name.replace(/\.pdf$/i, "") }; }
    checkCancel(job);

    progress("查询期刊水平（IF / 分区）…", 26);
    let jm = {};
    try { jm = await extractJournalMeta(meta.journal || "", api); } catch (e) { jm = {}; }

    // 中文论文：保留原文；英文论文：分段 + 双语翻译
    let blocks;
    if (detectChinese(paras)) {
      progress("整理中文原文…", 32);
      blocks = buildRawBlocks(paras);
    } else {
      progress("分段 + 双语翻译（可能需几分钟）…", 32);
      blocks = await translateAll(paras, progress, job, api);
    }

    progress("提取关键术语…", 90);
    let glossary = [];
    try { glossary = await extractGlossary(blocks, api); } catch (e) { glossary = []; }

    progress("生成阅读提示与创新点…", 95);
    let reading_notes = [];
    try { reading_notes = await extractReadingNotes(meta, blocks, api); } catch (e) { reading_notes = []; }
    const insight = buildInsight(meta, reading_notes);

    progress("生成中文速览…", 98);
    let summary = "";
    try { summary = await extractSummary(meta, blocks, api); } catch (e) { summary = ""; }

    const reader = buildPaper(meta, jm, blocks, glossary, reading_notes, insight, doc.numPages, summary);
    await UpStore.add({
      id: item.id, name: item.name, size: item.size, pages: item.pages,
      thumb: item.thumb, blob: item.blob, ts: item.ts, status: "已精读", reader: reader,
    });
    progress("✓ 精读完成，共 " + blocks.length + " 段。", 100);
    return reader;
  }

  function checkCancel(job) { if (job && job.cancelled) throw new Error("已取消"); }

  /* ================= LLM JSON 容错调用 ================= */
  function jsonParse(content) {
    if (!content) throw new Error("空响应");
    let s = String(content).trim();
    s = s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const a = s.indexOf("{"), b = s.lastIndexOf("}");
    if (a >= 0 && b > a) s = s.slice(a, b + 1);
    return JSON.parse(s);
  }
  // 调用并解析 JSON，失败自动重试（提示模型只输出 JSON）
  async function apiJSON(api, messages, opts) {
    const tries = 3;
    let lastErr;
    for (let i = 0; i < tries; i++) {
      try {
        const content = await api(messages, opts);
        return jsonParse(content);
      } catch (e) {
        lastErr = e;
        const retry = messages.map(m => Object.assign({}, m));
        const last = retry[retry.length - 1];
        last.content = last.content + "\n（上一条输出无法解析，请严格只输出合法 JSON 对象，不要任何多余文字或代码块。）";
        messages = retry;
      }
    }
    throw lastErr || new Error("JSON 解析失败");
  }

  /* ================= 元信息提取（LLM） ================= */
  async function extractMeta(firstText, fallbackName, api) {
    const system = "你是一位文献元数据提取器。从论文首页文本中提取信息，只输出一个合法 JSON 对象，不要任何前后缀。字段：{\"title\":\"论文完整标题\",\"authors\":[\"作者全名1\",\"作者全名2\"],\"journal\":\"期刊规范名\",\"doi\":\"DOI或空字符串\",\"year\":2020,\"abstract\":\"摘要原文（没有则为空字符串）\",\"keywords\":[\"关键词\"]}。要求：title 用原文完整标题（中文论文就用中文标题）；journal 用期刊名（中文期刊用中文名）；authors 是**完整的作者姓名列表**（尽量提取全部作者，只留姓名、去掉上标数字和单位标注）；abstract 保留原文语言。无法确定的字段填空或空数组。";
    const d = await apiJSON(api, [{ role: "system", content: system }, { role: "user", content: firstText }], { json: true, max_tokens: 900, temperature: 0.1 });
    const yearM = (itemYear => itemYear || (d.year && parseInt(d.year, 10)) || null)((firstText.match(/20\d\d/) || [null])[0]);
    return {
      title: (d.title || fallbackName).trim().slice(0, 200),
      authors: Array.isArray(d.authors) ? d.authors.filter(Boolean) : [],
      journal: (d.journal || "").trim(),
      doi: (d.doi || "").trim(),
      year: yearM,
      abstract: (d.abstract || "").trim(),
      keywords: Array.isArray(d.keywords) ? d.keywords.filter(Boolean) : [],
    };
  }

  // 常见期刊参考 IF / 分区兜底（大模型查不到时用）
  const KNOWN_JOURNALS = [
    { key: "molecules", data: { journal: "Molecules (MDPI)", if: 4.6, if_year: "近年(JCR)", cas: "3区", jcr: "Q2" } },
    { key: "polymer", data: { journal: "Polymers (MDPI)", if: 4.7, if_year: "近年(JCR)", cas: "3区", jcr: "Q1" } },
    { key: "nanomaterials", data: { journal: "Nanomaterials (MDPI)", if: 4.4, if_year: "近年(JCR)", cas: "3区", jcr: "Q1" } },
    { key: "ijms", data: { journal: "IJMS (MDPI)", if: 4.9, if_year: "近年(JCR)", cas: "2区", jcr: "Q1" } },
    { key: "pharmaceutics", data: { journal: "Pharmaceutics (MDPI)", if: 4.9, if_year: "近年(JCR)", cas: "2区", jcr: "Q1" } },
    { key: "acs applied materials", data: { journal: "ACS Appl. Mater. Interfaces", if: 8.3, if_year: "近年(JCR)", cas: "1区", jcr: "Q1" } },
    { key: "nanoscale", data: { journal: "Nanoscale (RSC)", if: 5.8, if_year: "近年(JCR)", cas: "2区", jcr: "Q1" } },
    { key: "macromolecular", data: { journal: "Macromol. Rapid Commun.", if: 4.2, if_year: "近年(JCR)", cas: "2区", jcr: "Q2" } },
  ];
  function fallbackJournal(journal) {
    if (!journal) return {};
    const j = journal.toLowerCase();
    const hit = KNOWN_JOURNALS.find(k => j.indexOf(k.key) >= 0);
    return hit ? Object.assign({}, hit.data, { journal: journal }) : {};
  }
  // 期刊水平：让大模型给出参考 IF / 分区，查不到则用已知库兜底
  async function extractJournalMeta(journal, api) {
    if (!journal) return {};
    try {
      const system = "你了解学术期刊的评价指标。请给出期刊《" + journal + "》近年的大致影响因子与分区，只输出 JSON：{\"if\":4.5,\"if_year\":\"近年(JCR)\",\"cas\":\"2区\",\"jcr\":\"Q1\"}。数值为参考近似值；若无法确定该期刊，输出 {}。";
      const d = await apiJSON(api, [{ role: "system", content: system }, { role: "user", content: journal }], { json: true, max_tokens: 300, temperature: 0.1 });
      if (d && (d.if || d.cas)) return { journal: journal, if: d.if, if_year: d.if_year, cas: d.cas, jcr: d.jcr };
    } catch (e) { /* 落到兜底 */ }
    const fb = fallbackJournal(journal);
    return fb;
  }

  // 页眉页脚/元信息/杂项过滤（通用：覆盖各类期刊的潜在干扰项）
  function isExtraNoise(text) {
    const t = text.trim();
    if (!t) return true;
    if (t.length < 2) return true;
    // —— 页码/卷期/DOI/网址 ——
    if (/\b20\d{2}\s*[,;．]\s*\d+\s*[,;．]\s*\d+/.test(t)) return true;   // Molecules 2025, 30, 2901
    if (/vol\.?\s*\d+/i.test(t) && /\b(no|issue|pp|page)\b/i.test(t)) return true;
    if (/第\s*\d+\s*页/.test(t)) return true;
    if (/^page\s*\d+(\s+of\s+\d+)?$/i.test(t)) return true;
    if (/^\d+\s*\/\s*\d+$/.test(t)) return true;
    if (/^\d+\s+of\s+\d+$/i.test(t)) return true;
    if (/^doi[: ]/i.test(t) || /\bdoi:\s*10\.\d+/i.test(t)) return true;
    if (/\bhttps?:\/\/\S+|www\.\S+/i.test(t) && /cite|mdpi|creativecommons|doi/i.test(t)) return true;
    // —— 编辑 / 审稿 / 日期 ——
    if (/学术编辑|客座编辑|责任编辑|guest editor|academic editor|handle editor|section editor|associate editor|editor-in-chief|invited editor/i.test(t)) return true;
    if (/收稿日期|修改日期|接收日期|发表日期|提交日期|投稿日期|received|revised|accepted|published|submitted|first published|available online|date of submission/i.test(t)) return true;
    if (/审稿|同行评审|peer.review|reviewer|referee/i.test(t) && t.length < 60) return true;
    // —— 引用 / 版权 / 许可 ——
    if (/引用信息|引用方式|如何引用|citation|how to cite|cite this/i.test(t)) return true;
    if (/版权|著作权|©|creative commons|license|licence|cc by|开放获取|open access|mdpi|elsivier|springer|wiley|巴塞尔|瑞士|permissions/i.test(t)) return true;
    // —— 邮箱 ——
    if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(t) && t.length < 60) return true;
    // —— 通讯/作者标注 ——
    if (/correspondence|通讯作者|these authors contributed equally|equally contributed|^[*†‡§#]/i.test(t) && t.length < 70) return true;
    return false;
  }

  // 声明/元信息章节标题：遇到就截断（后面的基金/利益冲突/作者贡献/参考文献等都不翻译）
  function isDeclHeading(text) {
    const t = text.trim();
    return /^(author contributions|authors' contributions|conflict(s)? of interest|funding|data availability|abbreviations|supplementary materials?|acknowledg(e)?ments|references|bibliography|ethical|institutional review|sample availability|patents)$/i.test(t)
      || /^(作者贡献|利益冲突|基金资助|数据可用性|缩写|补充材料|致谢|参考文献|伦理声明)$/.test(t);
  }

  // 归一化后再比对跨页重复（去掉页码，使"页眉+页码"的不同页变同一 key）
  function normKey(text) {
    return String(text || "").trim()
      .replace(/第\s*\d+\s*页[^一-龥A-Za-z0-9]*/g, "#P#")
      .replace(/\b\d+\s*\/\s*\d+\b/g, "#P#")
      .replace(/\b\d+\s+of\s+\d+\b/i, "#P#")
      .replace(/^page\s+\d+.*$/i, "PAGEHEADER");
  }

  /* ================= 文本提取（跨页页眉过滤 + 分段 + 章节） ================= */
  async function extractParagraphs(doc) {
    // Phase 1：收集所有页的行 + 各页宽度/高度
    const all = [], widths = {}, heights = {};
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      widths[p] = vp.width; heights[p] = vp.height;
      const tc = await page.getTextContent();
      for (const ln of toLines(tc.items)) all.push({ page: p, x: ln.x, y: ln.y, text: ln.text });
    }
    // Phase 2：分层过滤 —— ① 顶部/底部条带（页眉页脚位置） ② 跨页重复 ③ 内容杂项
    const freq = {};
    for (const l of all) { const k = normKey(l.text); freq[k] = (freq[k] || 0) + 1; }
    const minRepeat = Math.max(2, Math.ceil(doc.numPages * 0.3));
    const keep = all.filter(l => {
      // ① 位置：页眉页脚条带（顶部 5%、底部 5%）
      const h = heights[l.page] || 800;
      if (l.y < h * 0.05 || l.y > h * 0.96) return false;
      // ② 跨页重复
      if (freq[normKey(l.text)] >= minRepeat) return false;
      // ③ 内容杂项
      if (isExtraNoise(l.text)) return false;
      return true;
    });
    // Phase 3：按页分组为段落
    const paras = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const lines = keep.filter(l => l.page === p);
      if (!lines.length) continue;
      const w = widths[p];
      const left = lines.filter(l => l.x < w * 0.55);
      const right = lines.filter(l => l.x >= w * 0.55);
      const cols = (left.length >= 3 && right.length >= 3) ? [left, right] : [lines];
      for (const col of cols) {
        col.sort((a, b) => a.y - b.y);
        const gaps = [];
        for (let i = 1; i < col.length; i++) gaps.push(col[i].y - col[i - 1].y);
        gaps.sort((a, b) => a - b);
        const lineH = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 14;
        const threshold = Math.max(10, lineH * 1.5);
        let buf = [], prev = null;
        for (const ln of col) {
          if (isHeading(ln.text)) {
            if (buf.length) { pushPara(paras, buf, p); buf = []; }
            paras.push({ page: p, text: ln.text.trim(), heading: true });
            prev = ln.y;
            continue;
          }
          if (prev !== null && ln.y - prev > threshold) { pushPara(paras, buf, p); buf = []; }
          buf.push(ln.text);
          prev = ln.y;
        }
        if (buf.length) pushPara(paras, buf, p);
      }
    }
    // 遇到 声明/元信息 章节（基金/利益冲突/作者贡献/参考文献 等）后截断，不再翻译
    for (let i = 0; i < paras.length; i++) {
      if (isDeclHeading(paras[i].text)) {
        paras.length = i;
        break;
      }
    }
    if (!paras.length) throw new Error("未能从 PDF 提取到文本（可能是扫描件，暂不支持 OCR）");
    return paras;
  }
  // 过滤页码/页眉/页脚/版权等噪音行
  function isNoise(text) {
    const t = text.trim();
    if (!t) return true;
    if (t.length < 2) return true;
    if (/^\d+$/.test(t)) return true;                              // 纯页码
    if (/^\d+\s*[\/·]\s*\d+$/.test(t)) return true;               // 1/7
    if (/^\d+\s+of\s+\d+$/i.test(t)) return true;                  // 1 of 7
    if (/^page\s*\d+$/i.test(t)) return true;
    if (/©|all rights reserved|rights reserved/i.test(t)) return true;
    if (/^(received|accepted|revised|available online|doi[: ]|http[s]?:\/\/)/i.test(t)) return true;
    if (/^www\./i.test(t)) return true;
    if (/^((journal|the journal|polymer|biomaterials|nanoscale)\s+of\s+.+)$/i && t.length < 60) return true;
    return false;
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
      } else { cur.items.push({ x, s: it.str }); }
    }
    if (cur) lines.push(cur);
    return lines.map(l => ({ y: l.y, x: l.x, text: l.items.sort((a, b) => a.x - b.x).map(i => i.s).join(" ") }))
      .filter(l => l.text.trim().length > 0 && !isNoise(l.text));
  }
  function pushPara(paras, buf, page) {
    const text = buf.join(" ").replace(/\s+/g, " ").trim();
    if (text.length > 15) paras.push({ page, text });
  }

  // 去掉正文中的网址/DOI 链接
  function cleanUrl(text) {
    return String(text || "").replace(/https?:\/\/\S+|www\.\S+|doi:\s*\S+/gi, "").replace(/\s{2,}/g, " ").trim();
  }

  // 中文论文检测
  function detectChinese(paras) {
    const sample = paras.slice(0, 10).map(p => p.text).join("").slice(0, 2000);
    const cjk = (sample.match(/[一-鿿]/g) || []).length;
    return cjk / Math.max(1, sample.length) > 0.2;
  }

  // 章节/标题启发式（中英文）
  function isHeading(text) {
    const t = text.trim();
    if (t.length > 80) return false;
    if (/^\d+(\.\d+)*\.?\s+[A-Z]/.test(t)) return true;                       // 2.1 Materials
    if (/^(abstract|introduction|experimental|materials and methods|results|results and discussion|discussion|conclusion|conclusions|acknowledg(e)?ments|references|supporting information)$/i.test(t)) return true;
    // 中文章节标题
    if (/^(摘要|引言|前言|材料与方法|实验部分|实验|结果与讨论|结果|讨论|结论|总结|致谢|参考文献|补充材料)$/.test(t)) return true;
    if (/^[A-Z][A-Za-z ,&()\-]{3,70}$/.test(t) && !/[.!?]$/.test(t)) return true;  // 短英文标题行
    return false;
  }

  // 保留原文段落为块（zh 留空，阅读时选中即翻译）；标题行标为 heading
  function buildRawBlocks(paras) {
    const blocks = [];
    let curSection = "";
    for (const p of paras) {
      const isHead = !!p.heading;
      if (isHead) curSection = p.text.slice(0, 60);
      blocks.push({
        id: "S" + String(blocksSeq++).padStart(3, "0"),
        type: isHead ? "heading" : "paragraph",
        page: p.page, original: p.text, zh: "", section: curSection,
      });
    }
    return blocks;
  }

  /* ================= 分段 + 双语翻译 ================= */
  async function translateAll(paras, progress, job, api) {
    const blocks = [];
    let curSection = "";
    const chunks = [];
    let cur = [], curLen = 0;
    for (const p of paras) {
      if (cur.length && curLen + p.text.length > 1600) { chunks.push(cur); cur = []; curLen = 0; }
      cur.push(p); curLen += p.text.length;
    }
    if (cur.length) chunks.push(cur);
    let done = 0;
    for (let i = 0; i < chunks.length; i++) {
      checkCancel(job);
      const chunk = chunks[i];
      done += chunk.length;
      const pct = 32 + Math.round((done / paras.length) * 55);
      progress("翻译进度 " + Math.round((done / paras.length) * 100) + "%…", pct);
      let translations = [];
      try { translations = await translateChunk(chunk, api); }
      catch (e) { translations = chunk.map(() => ""); }
      for (let k = 0; k < chunk.length; k++) {
        const p = chunk[k];
        const isHead = !!p.heading;
        if (isHead) curSection = p.text.slice(0, 60);
        blocks.push({
          id: "S" + String(blocksSeq++).padStart(3, "0"),
          type: isHead ? "heading" : "paragraph",
          page: p.page, original: cleanUrl(p.text), zh: cleanUrl(translations[k] || ""),
          section: curSection,
        });
      }
    }
    return blocks;
  }
  async function translateChunk(chunk, api) {
    const numbered = chunk.map((p, i) => "【段" + (i + 1) + "】" + p.text).join("\n\n");
    const system = "你是学术翻译专家。将下面编号的段落逐段翻译成通顺的中文。输出 JSON {\"translations\":[\"第1段译文\",\"第2段译文\",...]}，数量与输入段数完全一致，不得合并省略；保留数字、单位、化学式、引文编号；段落中的网址链接保留原样不翻译。只输出 JSON。";
    const d = await apiJSON(api, [{ role: "system", content: system }, { role: "user", content: numbered }],
      { json: true, temperature: 0.2, max_tokens: Math.min(8000, Math.max(3000, Math.ceil(numbered.length * 4))) });
    const arr = (d && d.translations) || [];
    return chunk.map((p, i) => (arr[i] != null ? String(arr[i]) : ""));
  }

  /* ================= 术语 / 阅读提示 / 创新点 ================= */
  async function extractGlossary(blocks, api) {
    const text = blocks.slice(0, 18).map(b => b.original).join("\n").slice(0, 3200);
    if (!text) return [];
    const system = "从下面的学术文本中提取 8-18 个关键技术术语，只输出 JSON：{\"glossary\":[{\"term\":\"英文术语\",\"zh\":\"标准中文译名\"}]}";
    const d = await apiJSON(api, [{ role: "system", content: system }, { role: "user", content: text }], { json: true, max_tokens: 1000, temperature: 0.2 });
    return (d.glossary || []).map(g => ({ term: g.term || "", zh: g.zh || "", note: "" })).filter(g => g.term);
  }

  async function extractReadingNotes(meta, blocks, api) {
    const text = blocks.slice(0, 30).map(b => b.original).join("\n").slice(0, 4500);
    if (!text) return [];
    const system = "你是学术文献分析者。基于论文，给出 3-5 条批判性阅读批注：第1条 label 为「核心创新点」（概括本文最独特之处，引用具体方法/数据）；其余 label 为「值得推敲」或「方法要点」（指出局限、未量化之处、或方法学亮点）。只输出 JSON：{\"notes\":[{\"label\":\"核心创新点\",\"content\":\"...\"},{\"label\":\"值得推敲\",\"content\":\"...\"}]}";
    const d = await apiJSON(api, [{ role: "system", content: system }, { role: "user", content: "标题：" + (meta.title || "") + "\n\n正文：\n" + text }],
      { json: true, max_tokens: 2500, temperature: 0.4 });
    return (d.notes || []).map((n, i) => ({ num: i + 1, label: n.label || "批注", content: n.content || "" })).filter(n => n.content);
  }

  function buildInsight(meta, notes) {
    const innovation = [], directions = [], critical = [];
    for (const n of notes) {
      if (n.label && n.label.indexOf("创新") >= 0) innovation.push(n.content);
      else if (n.label && (n.label.indexOf("方向") >= 0 || n.label.indexOf("延伸") >= 0)) directions.push(n.content);
      else critical.push(n.content);
    }
    return { innovation: innovation.slice(0, 3), directions: directions.slice(0, 3), critical: critical.slice(0, 6) };
  }

  // 中文速览：这篇论文讲了什么 / 怎么做 / 结论
  async function extractSummary(meta, blocks, api) {
    const text = blocks.slice(0, 16).map(b => b.original).join("\n").slice(0, 3000);
    if (!text) return "";
    const system = "请用一段通顺的中文（150-250字）概括这篇论文：讲了什么（研究问题与思路）、怎么做（方法与材料）、主要结论。语言通俗，非专业读者也能看懂。只输出概括正文，不要标题。";
    const content = await api([{ role: "system", content: system }, { role: "user", content: "标题：" + (meta.title || "") + "\n摘要：" + (meta.abstract || "") + "\n正文要点：\n" + text }], { max_tokens: 700, temperature: 0.4 });
    return (content || "").trim().slice(0, 500);
  }

  /* ================= 组装 ================= */
  function buildPaper(meta, jm, blocks, glossary, reading_notes, insight, pages, summary) {
    const authors = (meta.authors || []).join(", ");
    return {
      id: "upload-" + Date.now(),
      title: meta.title || "（未命名上传文献）",
      venue: meta.journal || "本地上传",
      doi: meta.doi || "", year: meta.year || null,
      authors: authors, corresponding: "",
      keywords: meta.keywords || [],
      direction: "我的上传", tags: ["本地上传"],
      pages: pages, abstract: meta.abstract || (blocks[0] && blocks[0].original) || "",
      summary: summary || "",
      blocks: blocks, figures: [], glossary: glossary || [], reading_notes: reading_notes || [],
      insight: insight || { innovation: [], directions: [], critical: [] },
      journal_meta: jm || {}, markdown: "", uploaded: true,
    };
  }

  return { run, start, cancel, getStatus, jobs, onDone: null };
})();
