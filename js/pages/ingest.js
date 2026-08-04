/* ===== 自动精读引擎：上传的 PDF → 双语精读（全局后台任务） =====
   流程：pdf.js 提取全文 → 段落切分 → LLM 逐块双语翻译 → 提取术语 → 组装论文对象
   全局任务管理器：切换页面不中断，页面底部有悬浮进度条，完成后提醒。
*/
window.Ingest = (function () {
  "use strict";
  const A = window.App;
  const jobs = {};          // id -> {status, progress, name, cancelled}
  let indEl = null;

  // ---------- 全局任务管理器 ----------
  function start(item) {
    const id = item.id;
    if (jobs[id] && jobs[id].status === "running") return jobs[id].promise;
    const job = { status: "running", progress: 0, name: item.name, cancelled: false };
    jobs[id] = job;
    updateIndicator();
    job.promise = run(item, (msg, pct) => {
      job.progress = pct != null ? pct : job.progress;
      updateIndicator();
    }).then(reader => {
      job.status = "done"; job.reader = reader;
      updateIndicator();
      showDone(item, reader);
      return reader;
    }).catch(e => {
      job.status = "failed"; job.error = e.message;
      updateIndicator();
      throw e;
    });
    return job.promise;
  }

  function cancel(id) {
    if (jobs[id]) jobs[id].cancelled = true;
  }

  function getStatus(id) {
    return jobs[id] || null;
  }

  // 悬浮进度条（挂在 body，切换页面不消失）
  function ensureIndicator() {
    if (indEl) return indEl;
    indEl = A.el("div", { class: "ingest-bar", style: "display:none;" });
    document.body.appendChild(indEl);
    return indEl;
  }
  function updateIndicator() {
    const el = ensureIndicator();
    const running = Object.values(jobs).filter(j => j.status === "running");
    if (!running.length) {
      el.style.display = "none";
      return;
    }
    el.style.display = "flex";
    const j = running[0];
    el.innerHTML = "";
    el.appendChild(A.el("span", { class: "ib-icon", text: "⚙️" }));
    el.appendChild(A.el("div", { class: "ib-body" }, [
      A.el("div", { class: "ib-title", text: "自动精读中：" + (j.name || "").slice(0, 40) }),
      A.el("div", { class: "ib-prog" }, [A.el("div", { class: "ib-fill", style: "width:" + Math.max(3, j.progress) + "%;" })]),
    ]));
    el.appendChild(A.el("span", { class: "ib-pct", text: j.progress + "%" }));
    const cancelBtn = A.el("button", { class: "btn sm ghost", text: "✕" });
    cancelBtn.addEventListener("click", () => { cancel(running[0].id); A.toast("已请求取消"); });
    el.appendChild(cancelBtn);
  }

  function showDone(item, reader) {
    A.toast("✓ 精读完成：" + (item.name || "").slice(0, 30));
    if (Array.isArray(window.PAPERS) && reader) {
      window.PAPERS.push(reader);
    }
    if (window.Ingest.onDone) { try { window.Ingest.onDone(reader); } catch (e) { } }
    const t = setTimeout(() => {
      if (location.hash.indexOf("papers") >= 0 || location.hash.indexOf("home") >= 0) {
        location.hash = "#/papers";   // 触发重渲染，让新论文可见
      }
      clearTimeout(t);
    }, 400);
  }

  // ---------- 主流程 ----------
  async function run(item, progress) {
    if (!window.LLM || !window.LLM.hasConfig()) {
      throw new Error("请先在「设置」配置大模型 API 后再精读");
    }
    const job = jobs[item.id];
    progress("准备解析 PDF…", 3);
    const buf = await item.blob.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: buf }).promise;

    progress("提取全文（" + doc.numPages + " 页）…", 12);
    const paras = await extractParagraphs(doc);
    checkCancel(job);

    progress("识别标题与元信息…", 18);
    const meta = await extractMeta(paras, item);

    progress("逐段双语翻译中…", 25);
    const blocks = await translateAll(paras, progress, job);

    progress("提取关键术语…", 92);
    let glossary = [];
    try { glossary = await extractGlossary(blocks); } catch (e) { glossary = []; }

    const reader = buildPaper(meta, blocks, glossary, doc.numPages);
    await UpStore.add({
      id: item.id, name: item.name, size: item.size, pages: item.pages,
      thumb: item.thumb, blob: item.blob, ts: item.ts,
      status: "已精读", reader: reader,
    });
    progress("✓ 精读完成，共 " + blocks.length + " 段。", 100);
    return reader;
  }

  function checkCancel(job) {
    if (job && job.cancelled) throw new Error("已取消");
  }

  // ---------- 文本提取 ----------
  async function extractParagraphs(doc) {
    const paras = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const w = page.getViewport({ scale: 1 }).width;
      const tc = await page.getTextContent();
      const lines = toLines(tc.items);
      if (!lines.length) continue;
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
    return lines.map(l => ({ y: l.y, x: l.x, text: l.items.sort((a, b) => a.x - b.x).map(i => i.s).join(" ") }))
      .filter(l => l.text.trim().length > 0);
  }

  function pushPara(paras, buf, page) {
    const text = buf.join(" ").replace(/\s+/g, " ").trim();
    if (text.length > 15) paras.push({ page, text });
  }

  // ---------- 元信息 ----------
  async function extractMeta(paras, item) {
    let title = "";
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
  async function translateAll(paras, progress, job) {
    const blocks = [];
    const chunkSize = Math.min(6, Math.max(2, Math.floor(2800 / 80)));
    for (let i = 0; i < paras.length; i += chunkSize) {
      checkCancel(job);
      const chunk = paras.slice(i, i + chunkSize);
      const pct = 25 + Math.round((i / paras.length) * 62);
      progress("翻译进度 " + Math.round((i / paras.length) * 100) + "%（" + i + "/" + paras.length + " 段）…", pct);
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

  // ---------- 术语提取 ----------
  async function extractGlossary(blocks) {
    const text = blocks.slice(0, 18).map(b => b.original).join("\n").slice(0, 3200);
    if (!text) return [];
    const system = "从下面的学术文本中提取 8-18 个关键技术术语，只输出 JSON：{\"glossary\":[{\"term\":\"英文术语\",\"zh\":\"标准中文译名\"}]}";
    const content = await window.LLM.chat(
      [{ role: "system", content: system }, { role: "user", content: text }],
      { json: true, temperature: 0.2, max_tokens: 1000 }
    );
    let data;
    try { data = JSON.parse(content); } catch (e) { return []; }
    return (data.glossary || []).map(g => ({ term: g.term || "", zh: g.zh || "", note: "" })).filter(g => g.term);
  }

  // ---------- 组装 ----------
  function buildPaper(meta, blocks, glossary, pages) {
    return {
      id: "upload-" + Date.now(),
      title: meta.title || "（未命名上传文献）",
      venue: "本地上传", year: meta.year ? parseInt(meta.year, 10) : null,
      authors: "", corresponding: "", direction: "我的上传", tags: ["本地上传"],
      pages: pages, abstract: (blocks[0] && blocks[0].original) || "",
      blocks: blocks, figures: [], glossary: glossary || [], reading_notes: [],
      insight: { innovation: [], directions: [], critical: [] },
      journal_meta: {}, markdown: "", uploaded: true,
    };
  }

  return { run, start, cancel, getStatus, jobs, onDone: null };
})();
