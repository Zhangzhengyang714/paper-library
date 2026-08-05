/* ===== 精读阅读器 =====
   功能：双语逐段对照 · 左右对照(知云式) · 选中原文即翻译
         PDF导出 · 段落交互(复制/高亮/笔记) · 阅读进度 · 引用辅助
*/
window.Reader = (function () {
  "use strict";
  const A = window.App;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  };
  const keyHl = pid => "hl:" + pid;
  const keyNote = pid => "notes:" + pid;
  const keyProg = pid => "prog:" + pid;

  let curPaper = null;
  let readSet = null;
  let totalBlocks = 0;
  let readerEl = null;

  function render(view, id) {
    const paper = (window.PAPERS || []).find(p => p.id === id);
    view.innerHTML = "";
    if (!paper) {
      view.appendChild(A.el("div", { class: "placeholder" }, [
        A.el("h2", { text: "未找到论文：" + id }),
        A.el("p", {}, [A.el("a", { href: "#/papers", text: "返回论文库" })]),
      ]));
      return;
    }
    curPaper = paper;
    readSet = new Set(store.get(keyProg(paper.id), {}).read || []);
    try { localStorage.setItem("lastview:" + paper.id, String(Date.now())); } catch (e) { }
    const blocks = paper.blocks || [];
    totalBlocks = blocks.filter(b => b.type === "paragraph").length;

    readerEl = A.el("div", { class: "reader" });
    // 视图模式：上传论文默认"PDF 原文"（选中即翻译，不分段）；内置默认保存过的视图
    const hasPdf = !!paper.uploaded;
    const defaultView = hasPdf ? "pdfview" : store.get("readerview", "stack");
    if (defaultView === "side") readerEl.classList.add("side");
    if (defaultView === "rawdoc") readerEl.classList.add("rawdoc");
    if (defaultView === "pdfview") readerEl.classList.add("pdfview");
    if (store.get("readerviewraw")) readerEl.classList.add("raw");

    // ---- 头部 ----
    const head = A.el("div", { class: "reader-head no-print" });
    head.appendChild(A.el("h1", { text: paper.title }));
    const meta = A.el("div", { class: "reader-meta" }, [
      A.el("span", { text: "期刊：" + (paper.venue || "") + " · " + (paper.year || "") }),
      A.el("span", { text: "DOI：" + (paper.doi || "—") }),
      A.el("span", { text: "作者：" + (paper.authors || "") }),
      A.el("span", { text: "方向：" + (paper.direction || "") + " ｜ " + (paper.tags || []).join(" / ") }),
    ]);
    const jm = paper.journal_meta || {};
    if (jm.if) {
      const jb = A.el("div", { class: "jmeta" });
      jb.appendChild(A.el("span", { class: "jbadge if", text: "IF " + jm.if + "（" + (jm.if_year || "") + "）" }));
      jb.appendChild(A.el("span", { class: "jbadge cas", text: "中科院" + (jm.cas || "") }));
      if (jm.jcr) jb.appendChild(A.el("span", { class: "jbadge jcr", text: "JCR " + jm.jcr }));
      meta.appendChild(jb);
    }
    head.appendChild(meta);
    const actions = A.el("div", { class: "reader-actions" }, [
      A.el("button", { class: "btn primary", id: "btn-chat", text: "🤖 AI 答疑" }),
      A.el("button", { class: "btn", id: "btn-deep", text: "🧠 AI 思考解读" }),
      A.el("button", { class: "btn primary", id: "btn-print", text: "📄 导出 PDF" }),
      A.el("button", { class: "btn", id: "btn-cite", text: "📋 复制引用" }),
      A.el("button", { class: "btn", id: "btn-del", text: paper.uploaded ? "🗑 删除这篇" : "🗑 隐藏这篇" }),
      A.el("button", { class: "btn", id: "btn-top", text: "↑ 回到顶部" }),
    ]);
    head.appendChild(actions);
    readerEl.appendChild(head);

    // ---- 精读概览（上传论文：速览/摘要/关键词/阅读提示/创新点）----
    if (paper.uploaded && (paper.summary || paper.abstract || (paper.keywords && paper.keywords.length) || (paper.reading_notes && paper.reading_notes.length) || (paper.insight && ((paper.insight.innovation || []).length || (paper.insight.critical || []).length)))) {
      const ov = A.el("div", { class: "card overview", id: "overview" });
      ov.appendChild(A.el("div", { class: "ov-head", text: "📖 精读概览" }));
      if (paper.summary) {
        ov.appendChild(A.el("div", { class: "ov-label", text: "论文速览" }));
        ov.appendChild(A.el("p", { class: "ov-text", text: paper.summary }));
      }
      if (paper.abstract) {
        ov.appendChild(A.el("div", { class: "ov-label", text: "摘要（Abstract）" }));
        ov.appendChild(A.el("p", { class: "ov-text", text: paper.abstract }));
      }
      if (paper.keywords && paper.keywords.length) {
        const kw = A.el("div", { class: "tags", style: "margin:6px 0;" });
        for (const k of paper.keywords) kw.appendChild(A.el("span", { class: "tag", text: k }));
        ov.appendChild(A.el("div", { class: "ov-label", text: "关键词" }));
        ov.appendChild(kw);
      }
      if (paper.reading_notes && paper.reading_notes.length) {
        ov.appendChild(A.el("div", { class: "ov-label", text: "阅读提示" }));
        for (const n of paper.reading_notes) {
          ov.appendChild(A.el("p", { class: "ov-text", style: "margin:4px 0;", text: "· " + (n.label || "") + "：" + n.content }));
        }
      }
      if (paper.insight && (paper.insight.innovation || []).length) {
        ov.appendChild(A.el("div", { class: "ov-label", text: "核心创新点" }));
        for (const it of paper.insight.innovation) ov.appendChild(A.el("p", { class: "ov-text", style: "margin:4px 0;", text: "· " + it }));
      }
      readerEl.insertBefore(ov, readerEl.querySelector(".reader-toolbar"));
    }

    // ---- 工具栏 ----
    const bar = A.el("div", { class: "reader-toolbar" }, [
      A.el("span", { text: "视图：" }),
      viewToggle(defaultView, hasPdf),
      A.el("label", { class: "t-lock", style: "margin-left:8px;", title: "只看原文，选中文字可实时翻译" }, [
        (function(){ const c = A.el("input", { type: "checkbox", id: "btn-raw" }); c.addEventListener("change", () => {
          readerEl.classList.toggle("raw", c.checked);
          store.set("readerviewraw", c.checked ? "1" : "");
          A.toast(c.checked ? "已切换为仅原文（选中文字可实时翻译）" : "已恢复双语对照");
        }); return c; })(),
        A.el("span", { text: "仅原文" }),
      ]),
      A.el("span", { style: "margin-left:10px;", text: "阅读进度：" }),
      A.el("b", { id: "prog-pct", text: "0%" }),
      A.el("span", { style: "margin-left:10px;", text: "已读：" }),
      A.el("b", { id: "read-count", text: String(readSet.size) }),
      A.el("span", { text: "/" + totalBlocks }),
      A.el("button", { class: "btn sm", id: "btn-reset-prog", text: "重置进度" }),
    ]);
    readerEl.appendChild(bar);
    // 选词翻译提示
    readerEl.appendChild(A.el("div", { class: "sel-hint no-print", text: "💡 在左侧原文上按住鼠标选中一段文字，即可即时翻译（知云式）。" }));

    // ---- 正文 ----
    const body = A.el("div", { id: "blocks" });
    readerEl.appendChild(body);

    // ---- 连续原文视图（全文连续显示，选中即翻译）----
    const rawDoc = A.el("div", { class: "raw-doc", id: "raw-doc" });
    rawDoc.appendChild(A.el("div", { class: "raw-doc-hint no-print", text: "📖 全文原文 · 选中任意文字即可实时翻译" }));
    for (const b of (paper.blocks || [])) {
      if (!b.original) continue;
      if (b.type === "heading") rawDoc.appendChild(A.el("h3", { class: "raw-h", text: b.original }));
      else rawDoc.appendChild(A.el("p", { class: "raw-p", text: b.original }));
    }
    readerEl.appendChild(rawDoc);

    // ---- PDF 原文视图（上传论文默认：整页图片 + 文字层，选中即翻译）----
    if (hasPdf) buildPdfView(paper);

    const figByAfter = {};
    for (const f of (paper.figures || [])) figByAfter[f.placed_after] = (figByAfter[f.placed_after] || []).concat(f);
    const renderedFigs = new Set();
    for (const b of blocks) {
      if (b.type === "heading") body.appendChild(renderHeading(b));
      else body.appendChild(renderBlock(b));
      for (const f of (figByAfter[b.id] || [])) {
        if (renderedFigs.has(f.id)) continue;
        body.appendChild(renderFigure(f));
        renderedFigs.add(f.id);
      }
    }
    for (const f of (paper.figures || [])) {
      if (!renderedFigs.has(f.id)) body.appendChild(renderFigure(f));
    }

    // 术语表 / 阅读提示
    if (paper.glossary && paper.glossary.length) {
      const zone = A.el("div", { class: "zone" });
      zone.appendChild(A.el("h2", { text: "术语表 · Terminology（" + paper.glossary.length + " 条）" }));
      const table = A.el("table", { class: "data" });
      table.appendChild(A.el("thead", {}, [A.el("tr", {}, [th("术语"), th("中文译名"), th("备注")])]));
      const tbody = A.el("tbody");
      for (const g of paper.glossary) tbody.appendChild(A.el("tr", {}, [td(g.term), td(g.zh), td(g.note || "")]));
      table.appendChild(tbody);
      zone.appendChild(table);
      readerEl.appendChild(zone);
    }
    if (paper.reading_notes && paper.reading_notes.length) {
      const zone = A.el("div", { class: "zone" });
      zone.appendChild(A.el("h2", { text: "阅读提示 · Critical Reading Notes" }));
      for (const n of paper.reading_notes) {
        const item = A.el("div", { class: "note-item" });
        item.appendChild(A.el("span", { class: "note-label", text: (n.label || ("批注 " + n.num)) + "： " }));
        item.appendChild(document.createTextNode(n.content));
        zone.appendChild(item);
      }
      readerEl.appendChild(zone);
    }

    view.appendChild(readerEl);

    bindHead(paper);
    bindProgress(paper);
    bindSelectTranslate();
    A.renderMathIn(readerEl);

    // 定位跳转 / 恢复位置
    const gm = location.hash.match(/goto=([A-Za-z]\d+)/);
    if (gm) {
      setTimeout(() => {
        const t = document.getElementById("b-" + gm[1]);
        if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); t.classList.add("hl"); setTimeout(() => t.classList.remove("hl"), 2500); }
      }, 120);
    } else {
      const prog = store.get(keyProg(paper.id), {});
      if (prog.y) setTimeout(() => window.scrollTo(0, prog.y), 60);
    }
  }

  function th(t) { return A.el("th", { text: t }); }
  function td(t) { return A.el("td", { text: t }); }

  // 视图切换（PDF原文 / 连续原文 / 上下对照 / 左右对照）
  function viewToggle(defaultView, hasPdf) {
    const sel = A.el("select", { style: "margin-right:6px;" });
    if (hasPdf) sel.appendChild(A.el("option", { value: "pdfview", text: "PDF 原文(选中即翻译)" }));
    sel.appendChild(A.el("option", { value: "rawdoc", text: "连续原文(选中即翻译)" }));
    sel.appendChild(A.el("option", { value: "stack", text: "上下对照" }));
    sel.appendChild(A.el("option", { value: "side", text: "左右对照" }));
    sel.value = defaultView || store.get("readerview", "stack");
    sel.addEventListener("change", () => {
      const v = sel.value;
      store.set("readerview", v);
      readerEl.classList.toggle("side", v === "side");
      readerEl.classList.toggle("rawdoc", v === "rawdoc");
      readerEl.classList.toggle("pdfview", v === "pdfview");
      A.toast(v === "pdfview" ? "已切换为 PDF 原文（选中文字即可实时翻译）" : v === "rawdoc" ? "已切换为连续原文" : v === "side" ? "已切换为左右对照" : "已切换为上下对照");
    });
    return sel;
  }

  function renderHeading(b) {
    const cls = b.original && /^\d+(\.|　)/.test(b.original) ? "sec-heading" : "sub-heading";
    const h = A.el("h3", { class: cls, id: "s-" + b.id, "data-bid": b.id });
    h.appendChild(A.el("span", { text: b.original }));
    if (b.zh) h.appendChild(A.el("span", { style: "color:var(--ink-soft);font-weight:400;", text: "　/" + b.zh }));
    return h;
  }

  function renderBlock(b) {
    const div = A.el("div", { class: "block block-pair", id: "b-" + b.id, "data-bid": b.id });
    if (readSet.has(b.id)) div.classList.add("read-dot");
    if (b.heading_en) {
      div.appendChild(A.el("div", { class: "sub-heading", style: "margin:0 0 6px;", text: b.heading_en + (b.heading_zh ? " / " + b.heading_zh : "") }));
    }
    const bar = A.el("div", { class: "block-bar" });
    const src = A.el("span", { class: "block-src", text: b.id + (b.page ? " · p." + b.page : "") + (b.section ? " · " + b.section : "") });
    const acts = A.el("div", { class: "block-actions" }, [
      A.el("button", { class: "btn sm", "data-act": "copy-en", text: "复制原文" }),
      A.el("button", { class: "btn sm", "data-act": "copy-zh", text: "复制译文" }),
      A.el("button", { class: "btn sm", "data-act": "hl", text: "高亮" }),
      A.el("button", { class: "btn sm", "data-act": "note", text: "笔记" }),
    ]);
    bar.appendChild(src);
    bar.appendChild(acts);
    div.appendChild(bar);

    const orig = A.el("div", { class: "block-orig bp-orig" });
    orig.appendChild(A.el("span", { class: "bp-label", text: "原文" }));
    orig.appendChild(document.createTextNode(b.original));
    div.appendChild(orig);

    const zh = A.el("div", { class: "block-zh bp-zh" });
    zh.appendChild(A.el("span", { class: "bp-label", text: "中文" }));
    if (b.zh) zh.appendChild(document.createTextNode(b.zh));
    else zh.appendChild(A.el("span", { class: "note-hint", text: "（未翻译，选中上方原文文字即可实时翻译）" }));
    div.appendChild(zh);

    const noteZone = A.el("div", { class: "block-note", hidden: true });
    div.appendChild(noteZone);
    bindBlockActions(div, b, noteZone);
    return div;
  }

  function renderFigure(f) {
    const fig = A.el("figure", { class: "fig-card", id: "f-" + f.id, "data-fid": f.id });
    const img = A.el("img", { src: f.image, alt: f.caption_en || f.label, loading: "lazy" });
    img.onerror = () => { img.style.border = "1px dashed #f59e0b"; img.alt = "(图片缺失)"; };
    fig.appendChild(img);
    const cap = A.el("figcaption");
    cap.appendChild(A.el("div", { class: "fig-title", text: (f.label ? f.label + "　" : "") + "图片" }));
    if (f.caption_en) cap.appendChild(A.el("div", { class: "cap-en", text: "英文图注：" + f.caption_en }));
    if (f.caption_zh) cap.appendChild(A.el("div", { class: "cap-zh", text: "中文图注：" + f.caption_zh }));
    if (f.reading_note) cap.appendChild(A.el("div", { class: "cap-note", text: "阅读提示：" + f.reading_note }));
    fig.appendChild(cap);
    return fig;
  }

  /* ---------- 段落交互 ---------- */
  function bindBlockActions(div, b, noteZone) {
    const hlKey = keyHl(curPaper.id);
    const noteKey = keyNote(curPaper.id);
    div.querySelectorAll("[data-act]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === "copy-en") copyWithTip(b.original);
        else if (act === "copy-zh") copyWithTip(b.zh);
        else if (act === "hl") toggleHl(div, b.id, btn, hlKey);
        else if (act === "note") toggleNote(div, b.id, btn, noteZone, noteKey);
      });
    });
  }

  function copyWithTip(text) { A.copyText(text).then(ok => A.toast(ok ? "已复制到剪贴板" : "复制失败")); }

  function toggleHl(div, bid, btn, hlKey) {
    const set = new Set(store.get(hlKey, []));
    if (set.has(bid)) { set.delete(bid); div.classList.remove("hl"); btn.textContent = "高亮"; }
    else { set.add(bid); div.classList.add("hl"); btn.textContent = "取消高亮"; }
    store.set(hlKey, [...set]);
  }

  function toggleNote(div, bid, btn, noteZone, noteKey) {
    const notes = store.get(noteKey, {});
    if (!noteZone.hidden) { noteZone.hidden = true; return; }
    noteZone.innerHTML = "";
    const saved = notes[bid];
    const savedText = typeof saved === "string" ? saved : (saved && saved.text) || "";
    const savedTs = (saved && saved.ts) || 0;
    if (savedText) {
      const box = A.el("div", { class: "saved-note" });
      box.innerHTML = "<div class='note-hint'>📝 已保存笔记（Markdown）" + (savedTs ? " · " + fmtTs(savedTs) : "") + "：</div>" + A.mdToHtml(savedText);
      noteZone.appendChild(box);
    }
    const ta = A.el("textarea", { placeholder: "写下你的笔记（支持 Markdown，可加 #标签）…" });
    ta.value = savedText;
    const saveBtn = A.el("button", { class: "btn sm primary", text: "保存" });
    const delBtn = A.el("button", { class: "btn sm", text: "删除" });
    const row = A.el("div", { style: "display:flex;gap:8px;margin-top:8px;" }, [saveBtn, delBtn]);
    noteZone.appendChild(ta);
    noteZone.appendChild(row);
    saveBtn.addEventListener("click", () => {
      const v = ta.value.trim();
      if (v) notes[bid] = { text: v, ts: Date.now() }; else delete notes[bid];
      store.set(noteKey, notes);
      btn.innerHTML = notes[bid] ? "📝 笔记" : "笔记";
      noteZone.hidden = true; A.toast("笔记已保存");
    });
    delBtn.addEventListener("click", () => {
      delete notes[bid]; store.set(noteKey, notes);
      btn.textContent = "笔记"; noteZone.hidden = true; A.toast("笔记已删除");
    });
    noteZone.hidden = false;
  }

  /* ---------- 知云式：选中原文即翻译 ---------- */
  function bindSelectTranslate() {
    if (!window.Translator || !readerEl) return;
    let lastTxt = "";
    readerEl.addEventListener("mouseup", (e) => {
      const sel = window.getSelection();
      const txt = sel ? sel.toString().trim() : "";
      if (!txt || txt.length > 500) return;
      if (!e.target.closest(".bp-orig, .block-orig, .raw-doc, .raw-p, .pdf-view, .textLayer")) return;   // 只在原文区触发
      if (txt === lastTxt) return;
      lastTxt = txt;
      // 等 60ms 让鼠标松开的 selection 稳定，避免与按钮点击冲突
      setTimeout(() => { if (window.getSelection().toString().trim() === txt) doSelTranslate(e, txt); }, 60);
    });
    document.addEventListener("mousedown", () => { lastTxt = ""; hideTooltip(); });
  }

  function doSelTranslate(e, txt) {
    window.Translator.translate(txt, { langpair: "en|zh-CN", lockTerms: true, useZh: true })
      .then(r => {
        const tip = A.el("div", { class: "sel-tip" });
        tip.appendChild(A.el("div", { class: "st-en", text: txt }));
        tip.appendChild(A.el("div", { class: "st-zh", text: r.text || "（无结果）" }));
        const copy = A.el("button", { class: "btn sm", text: "复制译文" });
        copy.addEventListener("click", () => A.copyText(r.text).then(ok => A.toast(ok ? "已复制" : "复制失败")));
        tip.appendChild(copy);
        const close = A.el("button", { class: "btn sm ghost", text: "✕" });
        close.addEventListener("click", hideTooltip);
        tip.appendChild(close);
        positionTip(e, tip);
      })
      .catch(() => hideTooltip());
  }

  let tipEl = null;
  function positionTip(e, tip) {
    hideTooltip();
    tipEl = tip;
    tip.style.position = "fixed";
    document.body.appendChild(tip);
    const r = e.target.getBoundingClientRect();
    let x = e.clientX + 12, y = e.clientY + 12;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    if (x + tw > window.innerWidth - 8) x = e.clientX - tw - 12;
    if (y + th > window.innerHeight - 8) y = e.clientY - th - 12;
    tip.style.left = Math.max(4, x) + "px";
    tip.style.top = Math.max(4, y) + "px";
  }
  function hideTooltip() { if (tipEl) { tipEl.remove(); tipEl = null; } }

  /* ---------- 阅读进度 ---------- */
  function bindProgress(paper) {
    const progKey = keyProg(paper.id);
    const blocks = document.querySelectorAll("#blocks .block[data-bid]");
    const pctEl = document.getElementById("prog-pct");
    const countEl = document.getElementById("read-count");
    const resetBtn = document.getElementById("btn-reset-prog");
    function persist() {
      store.set(progKey, { y: window.scrollY, read: [...readSet] });
      const pct = totalBlocks ? Math.round((readSet.size / totalBlocks) * 100) : 0;
      if (pctEl) pctEl.textContent = pct + "%";
      if (countEl) countEl.textContent = String(readSet.size);
    }
    const persistDebounced = debounce(persist, 400);
    function onVisible(bid) {
      if (!readSet.has(bid)) {
        readSet.add(bid);
        const el2 = document.getElementById("b-" + bid);
        if (el2) el2.classList.add("read-dot");
        persistDebounced();
      }
    }
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) onVisible(en.target.dataset.bid); });
      }, { rootMargin: "0px 0px -10% 0px" });
      blocks.forEach(b => obs.observe(b));
    } else {
      blocks.forEach(b => readSet.add(b.dataset.bid));
      persistDebounced();
    }
    window.addEventListener("scroll", persistDebounced, { passive: true });
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        readSet = new Set();
        blocks.forEach(b => b.classList.remove("read-dot"));
        store.set(progKey, { y: 0, read: [] });
        persist(); A.toast("进度已重置");
      });
    }
    persist();
  }

  /* ---------- 头部操作 ---------- */
  function bindHead(paper) {
    const chatBtn = document.getElementById("btn-chat");
    if (chatBtn && window.ChatPanel) {
      chatBtn.addEventListener("click", () => window.ChatPanel.open(paper));
    }
    const printBtn = document.getElementById("btn-print");
    if (printBtn) printBtn.addEventListener("click", () => { A.toast("在打印对话框中选择“另存为 PDF”"); setTimeout(() => window.print(), 300); });
    const citeBtn = document.getElementById("btn-cite");
    if (citeBtn) citeBtn.addEventListener("click", () => A.copyText(window.Cite.gbt7714(paper)).then(ok => A.toast(ok ? "GB/T 7714 引用已复制" : "复制失败")));
    const deepBtn = document.getElementById("btn-deep");
    if (deepBtn) deepBtn.addEventListener("click", () => deepAnalyze(paper));

    const delBtn = document.getElementById("btn-del");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (paper.uploaded) {
          if (!confirm("确定删除这篇上传的论文吗？删除后不可恢复。")) return;
          try {
            await window.UpStore.removeByReaderId(paper.id);
            const idx = (window.PAPERS || []).findIndex(p => p.id === paper.id);
            if (idx >= 0) window.PAPERS.splice(idx, 1);
            A.toast("已删除");
            location.hash = "#/papers";
          } catch (e) { A.toast("删除失败：" + e.message); }
        } else {
          if (!confirm("确定隐藏这篇论文吗？可在论文库「显示已隐藏」中恢复。")) return;
          window.App.hidePaper(paper.id);
          A.toast("已隐藏");
          location.hash = "#/papers";
        }
      });
    }
    const topBtn = document.getElementById("btn-top");
    if (topBtn) topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  /* ---------- PDF 原文视图（上传论文：左=原 PDF 页，右=中文译文，选中即翻译） ---------- */
  function buildPdfView(paper) {
    const holder = A.el("div", { class: "pdf-view", id: "pdf-view" });
    holder.appendChild(A.el("div", { class: "raw-doc-hint no-print", text: "📄 左：PDF 原页　右：中文译文　｜　选中左侧文字可即时翻译" }));
    readerEl.appendChild(holder);
    holder.appendChild(A.el("p", { class: "sub", text: "正在渲染 PDF 页面…" }));
    (async () => {
      try {
        if (!window.pdfjsLib || !window.UpStore) { holder.innerHTML = "（当前环境不支持 PDF 渲染）"; return; }
        const ups = await window.UpStore.all();
        const item = ups.find(u => u.reader && u.reader.id === paper.id);
        if (!item || !item.blob) { holder.innerHTML = '<p class="sub">（未找到原 PDF，可能是旧版本上传，请删除后重新上传）</p>'; return; }
        const buf = await item.blob.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: buf }).promise;
        holder.innerHTML = "";
        // 自适应：测量容器宽度，决定页面渲染大小（左栏≈右栏）
        const holderW = holder.clientWidth || 900;
        const isNarrow = holderW < 700;
        const targetW = isNarrow ? holderW : Math.floor(holderW / 2);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const base = page.getViewport({ scale: 1 });
          const scale = Math.max(1.0, Math.min(2.4, targetW / base.width));
          const vp = page.getViewport({ scale });
          const row = A.el("div", { class: "pdf-page-row" + (isNarrow ? " narrow" : ""), "data-page": i });
          // 左：原 PDF 页面
          const wrap = A.el("div", { class: "pdf-page" });
          const canvas = A.el("canvas");
          canvas.width = vp.width; canvas.height = vp.height;
          canvas.style.width = vp.width + "px"; canvas.style.height = vp.height + "px";
          canvas.style.maxWidth = "100%";
          const ctx = canvas.getContext("2d");
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          wrap.appendChild(canvas);
          const tl = A.el("div", { class: "textLayer" });
          tl.style.width = vp.width + "px"; tl.style.height = vp.height + "px";
          try {
            await pdfjsLib.renderTextLayer({ textContentSource: await page.streamTextContent(), container: tl, viewport: vp, textDivs: [] }).promise;
          } catch (e) { /* 无文字层 */ }
          wrap.appendChild(tl);
          if (!tl.querySelector("span")) wrap.appendChild(A.el("div", { class: "no-tl", text: "（本页无文字层，无法选中翻译）" }));
          row.appendChild(wrap);
          // 右：中文译文（滚动到本页时懒加载并缓存）
          const trans = A.el("div", { class: "page-trans" });
          trans.appendChild(A.el("div", { class: "pt-head", text: "第 " + i + " 页 · 中文译文" }));
          const wait = A.el("p", { class: "sub pt-wait", text: "滚动到此处自动翻译…" });
          trans.appendChild(wait);
          row.appendChild(trans);
          holder.appendChild(row);
          const pn = i;
          const obs = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) { obs.disconnect(); translatePage(paper.id, page, pn, wait, trans); }
          }, { rootMargin: "300px 0px" });
          obs.observe(row);
        }
      } catch (e) {
        holder.innerHTML = '<p class="sub">PDF 渲染失败：' + A.escapeHtml(e.message) + "</p>";
      }
    })();
  }

  // 翻译 PDF 某一页的全文（缓存到 localStorage）
  async function translatePage(paperId, page, pageNum, wait, trans) {
    const key = "pgtr:" + paperId + ":" + pageNum;
    let cached = null;
    try { cached = localStorage.getItem(key); } catch (e) { }
    if (cached) { wait.textContent = ""; trans.appendChild(document.createTextNode(cached)); return; }
    if (!window.LLM || !window.LLM.hasConfig()) {
      wait.textContent = "配置大模型 API 后可查看整页译文；也可直接选中左侧原文即时翻译。";
      return;
    }
    wait.textContent = "正在翻译本页…";
    try {
      const tc = await page.getTextContent();
      const text = tc.items.map(it => it.str).join(" ").replace(/\s+/g, " ").slice(0, 4500);
      if (!text.trim()) { wait.textContent = "本页无文字，无需翻译。"; return; }
      const system = "你是专业学术翻译。把下面的英文翻译成通顺自然的中文，保留专业术语、数字、单位、化学式。只输出译文，不要任何解释。";
      const answer = await window.LLM.chat([{ role: "system", content: system }, { role: "user", content: text }], { max_tokens: 3200, temperature: 0.3 });
      wait.textContent = "";
      trans.appendChild(document.createTextNode(answer || "（无结果）"));
      try { localStorage.setItem(key, answer); } catch (e) { }
    } catch (e) {
      wait.textContent = "翻译失败：" + e.message;
    }
  }

  /* ---------- AI 思考解读 ---------- */
  function deepAnalyze(paper) {
    if (!window.LLM || !window.LLM.hasConfig()) {
      A.toast("请先到「设置」配置大模型 API");
      alert("请先到「设置」页配置大模型 API（如 DeepSeek），再使用 AI 思考解读。");
      return;
    }
    let panel = document.getElementById("deep-panel");
    if (!panel) {
      panel = A.el("div", { class: "card ai-block", id: "deep-panel" });
      readerEl.insertBefore(panel, readerEl.querySelector("#blocks"));
    }
    panel.innerHTML = '<div class="ai-head">🧠 AI 思考解读中…</div>';
    panel.scrollIntoView({ behavior: "smooth", block: "start" });

    const context = [
      "标题：" + paper.title,
      "期刊：" + (paper.venue || "") + " / " + (paper.year || ""),
      "作者：" + (paper.authors || ""),
      "摘要：" + (paper.abstract || "").slice(0, 800),
      "正文要点：" + (paper.blocks || []).filter(b => b.type === "paragraph").slice(0, 20).map(b => b.original).join("\n").slice(0, 5000),
    ].join("\n\n");
    const system = "你是一位学术阅读导师。请对下面这篇论文做一份**深入的思考解读**（全中文），用 Markdown 小标题组织，覆盖：这篇论文讲了什么（核心问题与思路）、它是怎么做的（方法路线）、创新点在哪（对比常规做法）、结果说明了什么、局限与未解决之处、以及如果你是研究者会怎么接着做。要有理有据，结合论文内容。";
    window.LLM.chat([{ role: "system", content: system }, { role: "user", content: context }], { max_tokens: 2200, temperature: 0.4 })
      .then(answer => {
        panel.innerHTML = '<div class="ai-head">🧠 AI 思考解读</div>' + A.mdToHtml(answer || "");
      })
      .catch(e => {
        panel.innerHTML = '<div class="ai-head">🧠 AI 思考解读</div><div class="t-err">AI 调用失败：' + A.escapeHtml(e.message) + "</div>";
      });
  }

  function debounce(fn, ms) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }
  function fmtTs(ts) {
    const d = new Date(ts);
    const p = n => (n < 10 ? "0" + n : n);
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  return { render };
})();
