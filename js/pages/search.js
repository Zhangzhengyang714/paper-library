/* ===== 点3：全文搜索（字段限定 + 片段预览） ===== */
window.Search = (function () {
  "use strict";
  const A = window.App;

  const FIELDS = {
    "blocks": "全文",
    "terms": "术语定义",
    "insight": "创新点",
    "notes": "阅读提示",
    "figures": "图表标题",
  };

  function esc(s) { return A.escapeHtml(s); }

  // 在 text 中找 query，返回带前后文的高亮片段
  function snippet(text, query, len) {
    len = len || 90;
    const q = query.toLowerCase();
    const low = text.toLowerCase();
    const i = low.indexOf(q);
    if (i < 0) return { html: esc(text.slice(0, len)) + "…", hit: false };
    const s = Math.max(0, i - len / 2);
    const e = Math.min(text.length, i + query.length + len / 2);
    let pre = (s > 0 ? "…" : "") + esc(text.slice(s, i));
    let hit = "<mark>" + esc(text.slice(i, i + query.length)) + "</mark>";
    let post = esc(text.slice(i + query.length, e)) + (e < text.length ? "…" : "");
    return { html: pre + hit + post, hit: true };
  }

  function collectField(p, field) {
    const out = [];
    if (field === "blocks") {
      for (const b of (p.blocks || [])) {
        if (b.type !== "paragraph") continue;
        out.push({ loc: b.id, section: b.section, text: b.original + "\n" + b.zh, paper: p });
      }
    } else if (field === "terms") {
      for (const g of (p.glossary || [])) {
        out.push({ loc: "术语", section: "术语表", text: g.term + " " + (g.zh || "") + " " + (g.note || ""), paper: p });
      }
    } else if (field === "insight") {
      const ins = (p.insight || {});
      const parts = [].concat(ins.innovation || [], ins.directions || [], ins.critical || []);
      parts.forEach((t, i) => out.push({ loc: "创新点" + (i + 1), section: "创新点", text: t, paper: p }));
      if (p.abstract) out.push({ loc: "摘要", section: "摘要", text: p.abstract, paper: p });
    } else if (field === "notes") {
      for (const n of (p.reading_notes || [])) {
        out.push({ loc: "批注" + n.num, section: (n.label || "阅读提示"), text: (n.label || "") + " " + n.content, paper: p });
      }
    } else if (field === "figures") {
      for (const f of (p.figures || [])) {
        out.push({ loc: f.id, section: f.label || "图", text: (f.label || "") + " " + f.caption_en + " " + f.caption_zh, paper: p });
      }
    }
    return out;
  }

  function render(view, param) {
    view.innerHTML = "";
    const papers = window.PAPERS || [];

    view.appendChild(A.el("h1", { class: "page-title", text: "全文搜索" }));

    const bar = A.el("div", { class: "filterbar" });
    const selField = A.el("select");
    for (const k in FIELDS) selField.appendChild(A.el("option", { value: k, text: FIELDS[k] }));
    const input = A.el("input", { type: "text", placeholder: "输入关键词，如 LCST / 溶血 / 静电纺丝…", style: "min-width:240px;flex:1;" });
    const btn = A.el("button", { class: "btn primary", text: "🔍 搜索" });
    bar.appendChild(selField); bar.appendChild(input); bar.appendChild(btn);
    view.appendChild(bar);

    const results = A.el("div", { id: "search-results" });
    view.appendChild(results);

    // 从 hash 预填 q=
    const qs = location.hash.indexOf("?") >= 0 ? location.hash.split("?")[1] : "";
    const params = new URLSearchParams(qs);
    if (params.get("q")) { input.value = params.get("q"); }

    function run() {
      const q = input.value.trim();
      if (!q) { results.innerHTML = ""; return; }
      const field = selField.value;
      results.innerHTML = "";
      results.appendChild(A.el("p", { class: "sub", text: "搜索中…" }));

      const hits = [];
      for (const p of papers) {
        for (const it of collectField(p, field)) {
          const sn = snippet(it.text, q);
          if (sn.hit) {
            hits.push({ paper: p, it, sn });
          }
        }
      }
      results.innerHTML = "";
      results.appendChild(A.el("p", { class: "sub", text: "共 " + hits.length + " 条结果（" + FIELDS[field] + "）" }));
      if (!hits.length) {
        results.appendChild(A.el("div", { class: "card sub", text: "没有匹配结果。" }));
        return;
      }
      // 按论文分组
      const groups = {};
      for (const h of hits) (groups[h.paper.id] = groups[h.paper.id] || []).push(h);
      for (const pid in groups) {
        const h0 = groups[pid][0];
        const p = h0.paper;
        const card = A.el("div", { class: "card search-group" });
        const head = A.el("div", { class: "search-head" });
        head.appendChild(A.el("a", { href: "#/paper/" + pid, text: p.title }));
        head.appendChild(A.el("span", { class: "note-loc", text: (p.venue || "") + " " + (p.year || "") + " · " + (p.direction || "") }));
        card.appendChild(head);
        for (const h of groups[pid]) {
          const row = A.el("div", { class: "search-hit" });
          const loc = A.el("a", { href: "#/paper/" + h.paper.id + "?goto=" + (h.it.loc || ""), class: "search-loc", text: "§" + (h.it.loc || "") + (h.it.section ? " · " + h.it.section : "") });
          row.appendChild(loc);
          const snDiv = A.el("div", { class: "search-sn" });
          snDiv.innerHTML = h.sn.html;
          row.appendChild(snDiv);
          card.appendChild(row);
        }
        results.appendChild(card);
      }
    }

    btn.addEventListener("click", run);
    input.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
    if (input.value) run();
  }

  return { render };
})();
