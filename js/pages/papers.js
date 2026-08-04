/* ===== 论文库 ===== */
window.Papers = {
  render(view, param) {
    const papers = window.PAPERS || [];
    const dirs = window.DIRECTIONS || [];

    const qs = (location.hash.indexOf("?") >= 0) ? location.hash.split("?")[1] : "";
    const params = new URLSearchParams(qs);
    const curDir = params.get("dir") || "";
    const curYear = params.get("year") || "";

    view.innerHTML = "";
    view.appendChild(window.App.el("h1", { class: "page-title", text: "论文库 · " + papers.length + " 篇" }));

    const years = [...new Set(papers.map(p => p.year).filter(Boolean))].sort((a, b) => b - a);

    const bar = window.App.el("div", { class: "filterbar" });
    const selDir = window.App.el("select");
    selDir.appendChild(window.App.el("option", { value: "", text: "全部方向" }));
    for (const d of dirs) selDir.appendChild(window.App.el("option", { value: d.name, text: d.name }));
    selDir.value = curDir;
    const selYear = window.App.el("select");
    selYear.appendChild(window.App.el("option", { value: "", text: "全部年份" }));
    for (const y of years) selYear.appendChild(window.App.el("option", { value: String(y), text: String(y) }));
    selYear.value = curYear;
    bar.appendChild(selDir);
    bar.appendChild(selYear);
    view.appendChild(bar);

    let filtered = papers;
    if (curDir) filtered = filtered.filter(p => p.direction === curDir);
    if (curYear) filtered = filtered.filter(p => String(p.year) === curYear);

    const grid = window.App.el("div", { class: "paper-grid" });
    for (const p of filtered) {
      grid.appendChild(paperCard(p));
    }
    if (!filtered.length) {
      grid.appendChild(window.App.el("p", { class: "sub", text: "没有符合条件的论文。" }));
    }
    view.appendChild(grid);

    // 筛选联动：更新 hash
    selDir.addEventListener("change", () => applyFilter(selDir.value, selYear.value));
    selYear.addEventListener("change", () => applyFilter(selDir.value, selYear.value));
  },
};

function applyFilter(dir, year) {
  const parts = [];
  if (dir) parts.push("dir=" + encodeURIComponent(dir));
  if (year) parts.push("year=" + year);
  location.hash = "#/papers" + (parts.length ? "?" + parts.join("&") : "");
}

function paperCard(p) {
  const A = window.App;
  const card = A.el("div", { class: "card paper-card", "data-id": p.id });

  // 首行：方向·年份 + 期刊徽章
  const top = A.el("div", { class: "pc-top" });
  top.appendChild(A.el("span", { class: "dir", text: p.direction + " · " + (p.year || "") }));
  const jm = p.journal_meta || {};
  if (jm.if) {
    const jb = A.el("span", { class: "pc-badges" });
    jb.appendChild(A.el("span", { class: "jbadge if", text: "IF " + jm.if }));
    jb.appendChild(A.el("span", { class: "jbadge cas", text: "中科院" + (jm.cas || "") }));
    top.appendChild(jb);
  }
  card.appendChild(top);

  const title = A.el("h3", { text: p.title });
  title.addEventListener("click", () => { location.hash = "#/paper/" + p.id; });
  card.appendChild(title);
  card.appendChild(A.el("div", { class: "meta", text: (p.authors || "").replace(/[,*†‡§]/g, "").slice(0, 90) + "…" }));
  if (p.abstract) card.appendChild(A.el("div", { class: "abs", text: p.abstract.slice(0, 160) + "…" }));

  const tags = A.el("div", { class: "tags" });
  for (const t of (p.tags || []).slice(0, 5)) tags.appendChild(A.el("span", { class: "tag", text: t }));
  card.appendChild(tags);

  const foot = A.el("div", { class: "pc-actions" });
  const readBtn = A.el("button", { class: "btn sm primary", text: "进入精读" });
  readBtn.addEventListener("click", (e) => { e.stopPropagation(); location.hash = "#/paper/" + p.id; });
  const citeBtn = A.el("button", { class: "btn sm", text: "📋 引用" });
  citeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    A.copyText(window.Cite.gbt7714(p)).then(ok => A.toast(ok ? "引用已复制" : "复制失败"));
  });
  foot.appendChild(readBtn);
  foot.appendChild(citeBtn);
  card.appendChild(foot);
  return card;
}
