/* ===== 创新点页（含 AI 提炼帮助） ===== */
window.Insights = (function () {
  "use strict";
  const A = window.App;

  function render(view) {
    view.innerHTML = "";
    const papers = window.PAPERS || [];

    view.appendChild(A.el("h1", { class: "page-title", text: "创新点 · 突破" }));
    view.appendChild(A.el("p", { class: "sub", text: "每篇论文的核心创新点与批判性批注；点击「AI 提炼」可让大模型结合摘要与术语生成更系统的分析（需在设置中配置 API）。" }));

    const list = A.el("div");
    for (const p of papers) list.appendChild(card(p));
    view.appendChild(list);
  }

  function card(p) {
    const ins = p.insight || {};
    const el = A.el("div", { class: "card", style: "margin-bottom:18px;" });
    const head = A.el("div", { class: "search-head" });
    head.appendChild(A.el("a", { href: "#/paper/" + p.id, text: p.title }));
    head.appendChild(A.el("span", { class: "note-loc", text: (p.direction || "") + " · " + (p.year || "") }));
    el.appendChild(head);

    if (ins.innovation && ins.innovation.length) {
      el.appendChild(A.el("h3", { style: "font-size:15px;margin:10px 0 6px;", text: "💡 核心创新点" }));
      for (const t of ins.innovation) el.appendChild(listItem(t));
    }
    if (ins.directions && ins.directions.length) {
      el.appendChild(A.el("h3", { style: "font-size:15px;margin:10px 0 6px;", text: "🔭 延伸方向" }));
      for (const t of ins.directions) el.appendChild(listItem(t));
    }
    if (ins.critical && ins.critical.length) {
      el.appendChild(A.el("h3", { style: "font-size:15px;margin:10px 0 6px;", text: "⚠️ 值得推敲 / 局限" }));
      for (const t of ins.critical.slice(0, 4)) el.appendChild(listItem(t));
    }

    // AI 提炼
    const aiBtn = A.el("button", { class: "btn", id: "ai-" + p.id, text: "✨ AI 提炼创新点" });
    el.appendChild(A.el("div", { style: "margin-top:12px;" }, [aiBtn]));
    const aiOut = A.el("div", { id: "ai-out-" + p.id });
    el.appendChild(aiOut);
    aiBtn.addEventListener("click", () => runAi(p, aiBtn, aiOut));
    return el;
  }

  function listItem(t) {
    const div = A.el("div", { style: "margin:4px 0;padding-left:14px;border-left:3px solid var(--line);" });
    div.appendChild(document.createTextNode(t));
    return div;
  }

  async function runAi(p, btn, out) {
    if (!window.LLM.hasConfig()) {
      out.innerHTML = "";
      out.appendChild(A.el("div", { class: "t-err", text: "未配置大模型 API。请先到「设置」填写 base_url / API Key。" }, [
        A.el("a", { href: "#/settings", style: "margin-left:8px;", text: "去设置 →" }),
      ]));
      return;
    }
    btn.disabled = true;
    btn.textContent = "AI 分析中…";
    out.innerHTML = A.el("p", { class: "sub", text: "正在结合摘要与术语生成创新点分析…" }).outerHTML;

    const glossary = (p.glossary || []).slice(0, 40).map(g => g.term + "=" + g.zh).join("; ");
    // 加入正文方法/结果段落作为上下文，让 AI 分析更有依据
    const bodyBlocks = (p.blocks || [])
      .filter(b => b.type === "paragraph")
      .map(b => b.section + "： " + b.original)
      .join("\n").slice(0, 6000);
    const readingNotes = (p.reading_notes || []).map(n => n.label + "：" + n.content).join("\n").slice(0, 1500);
    const prompt = [
      "你是一位学术文献分析专家。请基于下面的论文内容，输出一份**详尽**的结构化「创新点分析」。",
      "要求：内容要具体、有实质，每一条都尽量引用论文中的结构、方法或数据；只输出一个合法 JSON 对象，不要前后缀文字。字段如下：",
      "{",
      '  "innovation": ["3-6条核心创新点，每条1-2句，标注对应方法/结构/数据"],',
      '  "novelty": "相对现有工作的独特之处（写一段完整分析，约80-150字）",',
      '  "background": "研究背景与要解决的痛点（一段，约60-120字）",',
      '  "method_highlights": ["2-4条方法学亮点，如合成路线、表征手段或实验设计的巧思"],',
      '  "evidence": ["2-4条支撑核心结论的关键证据（对应图表、数据或结果）"],',
      '  "gaps": "局限与未解决问题（一段，约60-120字，具体指出未量化/未验证之处）",',
      '  "directions": ["3-4个可拓展方向，每个包含理由与初步思路"],',
      '  "questions": ["2-3个值得进一步深挖的研究问题"]',
      "}",
      "不要臆造原文没有的信息；信息不足时明确说明。",
      "",
      "论文标题：" + p.title,
      "期刊/年份：" + (p.venue || "") + " / " + (p.year || ""),
      "摘要：" + (p.abstract || "").slice(0, 800),
      "方向：" + (p.direction || "") + "　标签：" + (p.tags || []).join(", "),
      "已有创新点：" + ((p.insight && p.insight.innovation) || []).join("；"),
      "阅读提示：" + (readingNotes || "无"),
      "正文要点：" + (bodyBlocks || "无"),
      "关键术语：" + glossary,
    ].join("\n");

    try {
      const content = await window.LLM.chat([{ role: "user", content: prompt }], { json: true, max_tokens: 2600, temperature: 0.3 });
      let data;
      try { data = JSON.parse(content); } catch (e) { data = { innovation: [content], novelty: "", gaps: "", directions: [] }; }
      out.innerHTML = "";
      renderAi(out, data);
    } catch (e) {
      out.innerHTML = "";
      out.appendChild(A.el("div", { class: "t-err", text: "AI 调用失败：" + e.message }));
    } finally {
      btn.disabled = false;
      btn.textContent = "✨ AI 提炼创新点";
    }
  }

  function renderAi(out, d) {
    const box = A.el("div", { class: "ai-block" });
    box.appendChild(A.el("div", { class: "ai-head", text: "🤖 AI 分析结果" }));
    if (d.background) {
      box.appendChild(A.el("h4", { text: "研究背景与痛点" }));
      box.appendChild(A.el("p", { text: d.background }));
    }
    if (d.innovation && d.innovation.length) {
      box.appendChild(A.el("h4", { text: "核心创新点" }));
      for (const t of d.innovation) box.appendChild(listItem(t));
    }
    if (d.novelty) {
      box.appendChild(A.el("h4", { text: "独特之处" }));
      box.appendChild(A.el("p", { text: d.novelty }));
    }
    if (d.method_highlights && d.method_highlights.length) {
      box.appendChild(A.el("h4", { text: "方法学亮点" }));
      for (const t of d.method_highlights) box.appendChild(listItem(t));
    }
    if (d.evidence && d.evidence.length) {
      box.appendChild(A.el("h4", { text: "关键证据" }));
      for (const t of d.evidence) box.appendChild(listItem(t));
    }
    if (d.gaps) {
      box.appendChild(A.el("h4", { text: "局限 / 未解决问题" }));
      box.appendChild(A.el("p", { text: d.gaps }));
    }
    if (d.directions && d.directions.length) {
      box.appendChild(A.el("h4", { text: "可拓展方向" }));
      for (const t of d.directions) box.appendChild(listItem(t));
    }
    if (d.questions && d.questions.length) {
      box.appendChild(A.el("h4", { text: "值得深挖的问题" }));
      for (const t of d.questions) box.appendChild(listItem(t));
    }
    out.appendChild(box);
  }

  return { render };
})();
