/* ===== 主页：翻译优先 + 快速进入 ===== */
window.Home = {
  render(view) {
    view.innerHTML = "";
    const A = window.App;
    const papers = window.PAPERS || [];
    const terms = window.TERMS || [];
    const dirs = window.DIRECTIONS || [];
    const advisors = window.ADVISORS_MD || "";

    // ---- 顶部横幅（中性文案）----
    view.appendChild(A.el("div", { class: "hero" }, [
      A.el("h1", { text: "文献翻译 · 精读 · 知识库" }),
      A.el("p", { text: "在线翻译 + 术语锁定 · 全文中英对照精读 · 跨论文检索与笔记" }),
    ]));

    // ---- 快速翻译（点4）----
    const tCard = A.el("div", { class: "card", style: "margin-bottom:24px;" });
    tCard.appendChild(A.el("h2", { text: "🔤 快速翻译" }));
    window.Translate.mount(tCard);
    view.appendChild(tCard);

    // ---- 上传 PDF（拖拽 → 预览 → 确认）----
    if (window.pdfjsLib) {
      const upCard = A.el("div", { class: "card", style: "margin-bottom:24px;" });
      window.Uploads.widget(upCard);
      view.appendChild(upCard);
    }

    // ---- 快速进入 ----
    const qCard = A.el("div", { class: "card", style: "margin-bottom:24px;" });
    qCard.appendChild(A.el("h2", { text: "⚡ 快速进入" }));

    // 最近浏览
    const recent = recentPapers(papers);
    if (recent.length) {
      qCard.appendChild(A.el("div", { class: "sub", style: "margin:4px 0 8px;", text: "最近浏览（点击回到上次位置）：" }));
      const rw = A.el("div", { class: "quick-row" });
      for (const p of recent) {
        rw.appendChild(A.el("a", { class: "quick-chip", href: "#/paper/" + p.id, text: (p.year || "") + " " + p.title }));
      }
      qCard.appendChild(rw);
    }

    // 全部论文网格
    qCard.appendChild(A.el("div", { class: "sub", style: "margin:14px 0 8px;", text: "全部论文（" + papers.length + " 篇）：" }));
    const grid = A.el("div", { class: "quick-grid" });
    for (const p of papers) {
      const c = A.el("a", { class: "quick-card", href: "#/paper/" + p.id });
      c.appendChild(A.el("div", { class: "qc-title", text: p.title }));
      c.appendChild(A.el("div", { class: "qc-meta", text: (p.direction || "") + " · " + (p.year || "") + (p.journal_meta && p.journal_meta.if ? " · IF " + p.journal_meta.if : "") }));
      grid.appendChild(c);
    }
    qCard.appendChild(grid);
    view.appendChild(qCard);

    // ---- 统计 ----
    view.appendChild(A.el("div", { class: "stats" }, [
      statItem(papers.length, "篇精读论文"),
      statItem(terms.length, "条统一术语"),
      statItem(dirs.length, "个研究方向"),
      statItem(papers.reduce((s, p) => s + (p.blocks || []).length, 0), "个双语段落"),
    ]));

    // ---- 导师内容（可选，仅当 library/advisor 有文件）----
    if (advisors.trim()) {
      const adv = A.el("div", { class: "advisor", id: "advisor" });
      adv.innerHTML = A.mdToHtml(advisors);
      view.appendChild(adv);
    }

    A.renderMathIn(view);
  },
};

function statItem(n, label) {
  return window.App.el("div", { class: "stat" }, [
    window.App.el("b", { text: String(n) }),
    window.App.el("span", { text: label }),
  ]);
}

function recentPapers(papers) {
  const items = [];
  for (const p of papers) {
    try {
      const t = parseInt(localStorage.getItem("lastview:" + p.id) || "0", 10);
      if (t) items.push({ p, t });
    } catch (e) { /* ignore */ }
  }
  items.sort((a, b) => b.t - a.t);
  return items.slice(0, 4).map(x => x.p);
}
