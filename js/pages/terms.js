/* ===== 术语库页：统一术语 · 按论文归类 · 跨论文检索 ===== */
window.Terms = (function () {
  "use strict";
  const A = window.App;

  function render(view) {
    view.innerHTML = "";
    const terms = window.TERMS || [];
    const papers = window.PAPERS || [];
    const pTitle = {};
    for (const p of papers) pTitle[p.id] = p.title;

    view.appendChild(A.el("h1", { class: "page-title", text: "术语库 · " + terms.length + " 条" }));
    view.appendChild(A.el("p", { class: "sub", text: "跨论文统一的专业术语：翻译时自动锁定，保证译名一致。" }));

    const bar = A.el("div", { class: "filterbar" });
    const search = A.el("input", { type: "text", placeholder: "搜索术语 / 译名…", style: "min-width:220px;flex:1;" });
    const selPaper = A.el("select");
    selPaper.appendChild(A.el("option", { value: "", text: "全部论文" }));
    for (const p of papers) selPaper.appendChild(A.el("option", { value: p.id, text: (p.year || "") + " " + p.title.slice(0, 40) }));
    bar.appendChild(search);
    bar.appendChild(selPaper);
    view.appendChild(bar);

    const list = A.el("div");
    view.appendChild(list);

    function apply() {
      list.innerHTML = "";
      const q = search.value.trim().toLowerCase();
      const pid = selPaper.value;
      const rows = terms.filter(t => {
        if (q && !((t.term || "").toLowerCase().includes(q) || (t.zh || "").includes(q))) return false;
        if (pid && !(t.papers || []).includes(pid)) return false;
        return true;
      });
      list.appendChild(A.el("p", { class: "sub", text: "共 " + rows.length + " 条" }));
      if (!rows.length) { list.appendChild(A.el("div", { class: "card sub", text: "没有匹配的术语。" })); return; }
      const table = A.el("table", { class: "data" });
      table.appendChild(A.el("thead", {}, [A.el("tr", {}, [th("术语"), th("中文译名"), th("出现在论文"), th("备注")])]));
      const tbody = A.el("tbody");
      for (const t of rows) {
        const names = (t.papers || []).slice(0, 4).map(id => {
          const a = A.el("a", { href: "#/paper/" + id, text: (pTitle[id] || id).slice(0, 24) + (pTitle[id] && pTitle[id].length > 24 ? "…" : "") });
          return a;
        });
        const namesTd = A.el("td");
        for (const a of names) { namesTd.appendChild(a); namesTd.appendChild(document.createTextNode("  ")); }
        if ((t.papers || []).length > 4) namesTd.appendChild(A.el("span", { class: "note-loc", text: "等 " + t.papers.length + " 篇" }));
        const note = (t.notes && Object.keys(t.notes).length) ? Object.values(t.notes)[0] : "";
        tbody.appendChild(A.el("tr", {}, [
          td(t.term + (t.conflict ? " ⚠" : "")), td(t.zh), namesTd, td(note || ""),
        ]));
      }
      table.appendChild(tbody);
      list.appendChild(table);
    }

    search.addEventListener("input", apply);
    selPaper.addEventListener("change", apply);
    apply();
  }

  function th(t) { return window.App.el("th", { text: t }); }
  function td(t) { return window.App.el("td", { text: t }); }

  return { render };
})();
