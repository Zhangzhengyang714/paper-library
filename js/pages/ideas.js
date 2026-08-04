/* ===== 思路启发页：交叉碰撞 + 反向启发（LLM / 规则版） ===== */
window.Ideas = (function () {
  "use strict";
  const A = window.App;

  function render(view) {
    view.innerHTML = "";
    const papers = window.PAPERS || [];
    view.appendChild(A.el("h1", { class: "page-title", text: "研究思路启发" }));
    view.appendChild(A.el("p", { class: "sub", text: "「交叉碰撞」：选几篇论文/方向，让 AI 给出跨论文的突破思路；「反向启发」：把实验瓶颈告诉 AI，检索相关文献并给出机制解释。配置大模型 API 后效果最佳。" }));

    view.appendChild(crossPollination(papers));
    view.appendChild(reverseIdea(papers));
  }

  /* ---------- 交叉碰撞 ---------- */
  function crossPollination(papers) {
    const card = A.el("div", { class: "card", style: "margin-bottom:24px;" });
    card.appendChild(A.el("h2", { style: "font-size:17px;", text: "① 交叉碰撞 · 跨论文研究思路" }));

    const selected = new Set();
    const wrap = A.el("div", { class: "ideas-papers" });
    for (const p of papers) {
      const label = A.el("label", { class: "ideas-pick" });
      const cb = A.el("input", { type: "checkbox", value: p.id });
      cb.addEventListener("change", () => { cb.checked ? selected.add(p.id) : selected.delete(p.id); });
      label.appendChild(cb);
      label.appendChild(A.el("span", { text: (p.year || "") + " " + p.title.slice(0, 42) + " · " + (p.direction || "") }));
      wrap.appendChild(label);
    }
    card.appendChild(wrap);
    card.appendChild(A.el("p", { class: "sub", style: "margin:8px 0;", text: "（勾选至少 2 篇，让 AI 在它们之间找结合点）" }));

    const btnRow = A.el("div", { class: "t-btns" });
    const go = A.el("button", { class: "btn primary", text: "✨ 生成跨论文思路" });
    const status = A.el("span", { class: "t-status" });
    btnRow.appendChild(go); btnRow.appendChild(status);
    card.appendChild(btnRow);
    const out = A.el("div");
    card.appendChild(out);

    go.addEventListener("click", async () => {
      const picked = papers.filter(p => selected.has(p.id));
      if (picked.length < 2) { A.toast("请至少勾选 2 篇论文"); return; }
      status.textContent = "思考中…";
      try {
        if (window.LLM.hasConfig()) {
          const ideas = await llmCross(picked);
          renderIdeas(out, ideas);
        } else {
          renderIdeas(out, ruleCross(picked));
          status.textContent = "（规则版：未配置 AI）";
        }
        status.textContent = "";
      } catch (e) { status.textContent = "失败：" + e.message; }
    });
    return card;
  }

  async function llmCross(picked) {
    const detail = picked.map((p, i) =>
      (i + 1) + ".《" + p.title + "》方向：" + (p.direction || "") + "；标签：" + (p.tags || []).join(", ") +
      "；摘要：" + (p.abstract || "").slice(0, 220) +
      "；创新点：" + (((p.insight || {}).innovation || [])[0] || "").slice(0, 150)).join("\n");
    const system = "你是一位生物医用高分子材料领域的研究导师。基于选中的论文，给出 2-3 个具体的跨论文研究思路。要求：**所有内容一律用中文输出**（英文术语可保留原文）；每条含 title（一句话中文可执行命题）、rationale（中文理由，必须引用选中论文的具体方法/结果）、approach（中文做法，落到具体方法/材料）、connects（中文对应研究方向）。只输出 JSON：{\"ideas\":[{\"title\":\"\",\"rationale\":\"\",\"approach\":\"\",\"connects\":\"\"}]}";
    const content = await window.LLM.chat([{ role: "system", content: system }, { role: "user", content: detail }], { json: true, max_tokens: 1500, temperature: 0.5 });
    try { return JSON.parse(content).ideas || []; } catch (e) { return [{ title: content.slice(0, 120), rationale: "", approach: "" }]; }
  }

  function ruleCross(picked) {
    const ideas = [];
    for (let i = 0; i < Math.min(picked.length, 3); i++) {
      for (let j = i + 1; j < Math.min(picked.length, 4); j++) {
        const a = picked[i], b = picked[j];
        ideas.push({
          title: `结合「${a.direction}」与「${b.direction}」的交叉研究`,
          rationale: `将《${a.title.slice(0, 22)}…》的技术路线与《${b.title.slice(0, 22)}…》的材料/体系结合，探索协同增效。`,
          approach: "先分别梳理两篇的关键方法与指标，再设计结合点（材料×场景 / 技术×载体），用现有表征手段验证。",
          connects: a.direction + " + " + b.direction,
        });
        if (ideas.length >= 3) break;
      }
      if (ideas.length >= 3) break;
    }
    return ideas;
  }

  function renderIdeas(out, ideas) {
    out.innerHTML = "";
    if (!ideas.length) { out.appendChild(A.el("p", { class: "sub", text: "未能生成思路。" })); return; }
    ideas.forEach((it, i) => {
      const item = A.el("div", { class: "note-item idea-item" });
      item.appendChild(A.el("div", { class: "note-label", text: "思路 " + (i + 1) + "：" + (it.title || "") }));
      if (it.rationale) item.appendChild(A.el("p", { style: "margin:6px 0 2px;", text: "理由：" + it.rationale }));
      if (it.approach) item.appendChild(A.el("p", { style: "margin:4px 0;", text: "做法：" + it.approach }));
      if (it.connects) item.appendChild(A.el("span", { class: "tag", text: it.connects }));
      out.appendChild(item);
    });
  }

  /* ---------- 反向启发 ---------- */
  function reverseIdea(papers) {
    const card = A.el("div", { class: "card" });
    card.appendChild(A.el("h2", { style: "font-size:17px;", text: "② 反向启发 · 从实验瓶颈找答案" }));

    const ta = A.el("textarea", { class: "t-input", style: "min-height:90px;", placeholder: "描述你遇到的实验现象/失败/瓶颈，例如：细胞在 37°C 培养后大量死亡，怀疑与材料释放有关…" });
    card.appendChild(ta);
    const btnRow = A.el("div", { class: "t-btns" });
    const go = A.el("button", { class: "btn primary", text: "🔍 检索并分析" });
    const status = A.el("span", { class: "t-status" });
    btnRow.appendChild(go); btnRow.appendChild(status);
    card.appendChild(btnRow);
    const out = A.el("div");
    card.appendChild(out);

    go.addEventListener("click", async () => {
      const q = ta.value.trim();
      if (!q) { A.toast("请描述你的实验现象"); return; }
      status.textContent = "检索相关段落…";
      const rel = findRelevant(papers, q, 4);
      status.textContent = "分析中…";
      try {
        if (window.LLM.hasConfig()) {
          const exps = await llmReverse(q, rel);
          renderExplanations(out, exps, rel);
        } else {
          renderRelevantOnly(out, rel);
          status.textContent = "（未配置 AI：仅列出相关文献段落）";
        }
        status.textContent = "";
      } catch (e) { status.textContent = "失败：" + e.message; }
    });
    return card;
  }

  function findRelevant(papers, q, n) {
    const toks = String(q).toLowerCase().split(/[\W一-鿿]+/).filter(w => w.length >= 3);
    const cjk = String(q).match(/[一-鿿]{2,}/g) || [];
    const scored = [];
    for (const p of papers) {
      for (const b of (p.blocks || [])) {
        if (b.type !== "paragraph") continue;
        const hay = (b.original + " " + b.zh).toLowerCase();
        let s = 0;
        for (const t of toks) if (hay.includes(t)) s += 2;
        for (const c of cjk) if (hay.includes(c.toLowerCase())) s += 2;
        if (s > 0) scored.push({ p, b, s });
      }
    }
    scored.sort((x, y) => y.s - x.s);
    return scored.slice(0, n);
  }

  async function llmReverse(q, rel) {
    const ctx = rel.map(r => "【" + r.p.title.slice(0, 30) + "｜" + r.b.id + "】" + r.b.original.slice(0, 200)).join("\n");
    const system = "你是一位实验科学指导。下面是研究者遇到的实验现象和文献库中可能相关的段落。请给出 2-3 个可能的机制解释或排查方向。每个：cause（一句话原因）、support（『文献支持』或『推测』）、detail（具体解释与建议）。只输出 JSON：{\"explanations\":[{\"cause\":\"\",\"support\":\"\",\"detail\":\"\"}]}";
    const content = await window.LLM.chat([{ role: "system", content: system }, { role: "user", content: "现象：" + q + "\n\n相关文献段落：\n" + (ctx || "（无直接相关段落）") }], { json: true, max_tokens: 1200, temperature: 0.4 });
    try { return JSON.parse(content).explanations || []; } catch (e) { return []; }
  }

  function renderExplanations(out, exps, rel) {
    out.innerHTML = "";
    if (exps.length) {
      exps.forEach((e, i) => {
        const item = A.el("div", { class: "note-item idea-item" });
        item.appendChild(A.el("div", { class: "note-label", text: "解释 " + (i + 1) + "：" + (e.cause || "") + "　" + A.el("span", { class: "tag", text: e.support || "推测" }).outerHTML }));
        item.appendChild(A.el("p", { style: "margin:6px 0;", text: e.detail || "" }));
        out.appendChild(item);
      });
    } else {
      out.appendChild(A.el("p", { class: "sub", text: "AI 未能生成解释，以下为相关文献段落。" }));
    }
    renderRelevantOnly(out, rel);
  }

  function renderRelevantOnly(out, rel) {
    out.appendChild(A.el("div", { class: "note-label", style: "margin-top:10px;", text: "相关文献段落：" }));
    if (!rel.length) { out.appendChild(A.el("p", { class: "sub", text: "未检索到相关段落。" })); return; }
    for (const r of rel) {
      const item = A.el("div", { class: "search-hit" });
      item.appendChild(A.el("a", { href: "#/paper/" + r.p.id + "?goto=" + r.b.id, class: "search-loc", text: r.p.title.slice(0, 28) + " §" + r.b.id }));
      item.appendChild(A.el("div", { class: "search-sn", text: r.b.original.slice(0, 180) + "…" }));
      out.appendChild(item);
    }
  }

  return { render };
})();
