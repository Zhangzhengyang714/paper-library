/* ===== 论文库（来源筛选 + 文件夹 + 上传删除） ===== */
window.Papers = {
  render(view, param) {
    const papers = window.PAPERS || [];
    const dirs = window.DIRECTIONS || [];

    const qs = (location.hash.indexOf("?") >= 0) ? location.hash.split("?")[1] : "";
    const params = new URLSearchParams(qs);
    const curDir = params.get("dir") || "";
    const curYear = params.get("year") || "";
    const curFolder = params.get("folder") || "";
    const folders = window.Lib ? window.Lib.folders() : [];

    view.innerHTML = "";
    view.appendChild(window.App.el("h1", { class: "page-title", text: "论文库 · " + papers.length + " 篇" }));

    const years = [...new Set(papers.map(p => p.year).filter(Boolean))].sort((a, b) => b - a);

    const bar = window.App.el("div", { class: "filterbar" });
    const selSrc = window.App.el("select");
    selSrc.appendChild(window.App.el("option", { value: "", text: "全部文献" }));
    selSrc.appendChild(window.App.el("option", { value: "pre", text: "内置文献" }));
    selSrc.appendChild(window.App.el("option", { value: "mine", text: "我的上传" }));
    const selDir = window.App.el("select");
    selDir.appendChild(window.App.el("option", { value: "", text: "全部方向" }));
    for (const d of dirs) selDir.appendChild(window.App.el("option", { value: d.name, text: d.name }));
    selDir.value = curDir;
    const selYear = window.App.el("select");
    selYear.appendChild(window.App.el("option", { value: "", text: "全部年份" }));
    for (const y of years) selYear.appendChild(window.App.el("option", { value: String(y), text: String(y) }));
    selYear.value = curYear;

    // 文件夹筛选
    const selFolder = window.App.el("select");
    selFolder.appendChild(window.App.el("option", { value: "", text: "全部文件夹" }));
    selFolder.appendChild(window.App.el("option", { value: "_none", text: "📁 未分类" }));
    for (const f of folders) selFolder.appendChild(window.App.el("option", { value: f.id, text: "📁 " + f.name }));
    if (curFolder === "_none") selFolder.value = "_none";
    else if (curFolder) selFolder.value = curFolder;
    const btnNew = window.App.el("button", { class: "btn sm", text: "＋ 新建文件夹" });
    const btnMgr = window.App.el("button", { class: "btn sm", text: "🗂 管理" });

    bar.appendChild(selSrc);
    bar.appendChild(selDir);
    bar.appendChild(selYear);
    bar.appendChild(selFolder);
    bar.appendChild(btnNew);
    bar.appendChild(btnMgr);
    view.appendChild(bar);

    let filtered = papers;
    if (curDir) filtered = filtered.filter(p => p.direction === curDir);
    if (curYear) filtered = filtered.filter(p => String(p.year) === curYear);
    const src = params.get("src");
    if (src === "mine") filtered = filtered.filter(p => p.uploaded);
    else if (src === "pre") filtered = filtered.filter(p => !p.uploaded);
    else if (src) selSrc.value = src;
    if (curFolder === "_none") filtered = filtered.filter(p => !(window.Lib && window.Lib.folderOf(p.id)));
    else if (curFolder) filtered = filtered.filter(p => window.Lib && window.Lib.folderOf(p.id) === curFolder);

    const grid = window.App.el("div", { class: "paper-grid" });
    for (const p of filtered) grid.appendChild(paperCard(p));
    if (!filtered.length) grid.appendChild(window.App.el("p", { class: "sub", text: "没有符合条件的论文。" }));
    view.appendChild(grid);

    // 筛选联动
    selSrc.addEventListener("change", () => applyFilter(selSrc.value, selDir.value, selYear.value, selFolder.value));
    selDir.addEventListener("change", () => applyFilter(selSrc.value, selDir.value, selYear.value, selFolder.value));
    selYear.addEventListener("change", () => applyFilter(selSrc.value, selDir.value, selYear.value, selFolder.value));
    selFolder.addEventListener("change", () => applyFilter(selSrc.value, selDir.value, selYear.value, selFolder.value));

    // 显示已隐藏的内置论文（恢复入口）
    renderHidden(view);

    // 新建文件夹
    btnNew.addEventListener("click", () => {
      const name = prompt("文件夹名称：", "");
      if (!name || !name.trim()) return;
      window.Lib.createFolder(name);
      location.hash = "#/papers";
    });
    // 管理文件夹（重命名 / 删除）
    btnMgr.addEventListener("click", () => {
      if (!folders.length) { Atoast("还没有文件夹，点「＋ 新建文件夹」创建。"); return; }
      const opts = folders.map((f, i) => (i + 1) + "）" + f.name).join("\n");
      const input = prompt("输入要删除的文件夹编号（删除后其中的论文回到「未分类」）：\n" + opts, "");
      const idx = parseInt(input, 10) - 1;
      if (idx >= 0 && idx < folders.length) {
        if (confirm("删除文件夹「" + folders[idx].name + "」？")) {
          window.Lib.deleteFolder(folders[idx].id);
          location.hash = "#/papers";
        }
      }
    });
  },
};

function Atoast(m) { if (window.App && window.App.toast) window.App.toast(m); }

function applyFilter(src, dir, year, folder) {
  const parts = [];
  if (src) parts.push("src=" + encodeURIComponent(src));
  if (dir) parts.push("dir=" + encodeURIComponent(dir));
  if (year) parts.push("year=" + year);
  if (folder) parts.push("folder=" + encodeURIComponent(folder));
  location.hash = "#/papers" + (parts.length ? "?" + parts.join("&") : "");
}

function paperCard(p) {
  const A = window.App;
  const card = A.el("div", { class: "card paper-card", "data-id": p.id });

  // 首行：方向·年份 + 来源徽章 + 期刊徽章
  const top = A.el("div", { class: "pc-top" });
  top.appendChild(A.el("span", { class: "dir", text: p.direction + " · " + (p.year || "") }));
  const jb = A.el("span", { class: "pc-badges" });
  if (p.uploaded) jb.appendChild(A.el("span", { class: "jbadge up", text: "📤 我的上传" }));
  const jm = p.journal_meta || {};
  if (jm.if) {
    jb.appendChild(A.el("span", { class: "jbadge if", text: "IF " + jm.if }));
    jb.appendChild(A.el("span", { class: "jbadge cas", text: "中科院" + (jm.cas || "") }));
  }
  if (jb.childNodes.length) top.appendChild(jb);
  card.appendChild(top);

  const title = A.el("h3", { text: p.title });
  title.addEventListener("click", () => { location.hash = "#/paper/" + p.id; });
  card.appendChild(title);
  card.appendChild(A.el("div", { class: "meta", text: (p.authors || "").replace(/[,*†‡§]/g, "").slice(0, 90) + "…" }));
  if (p.abstract) card.appendChild(A.el("div", { class: "abs", text: p.abstract.slice(0, 160) + "…" }));

  const tags = A.el("div", { class: "tags" });
  for (const t of (p.tags || []).slice(0, 5)) tags.appendChild(A.el("span", { class: "tag", text: t }));
  card.appendChild(tags);

  // 底部操作：进入精读 / 引用 / 放入文件夹 / 删除（仅上传）
  const foot = A.el("div", { class: "pc-actions" });
  const readBtn = A.el("button", { class: "btn sm primary", text: "进入精读" });
  readBtn.addEventListener("click", (e) => { e.stopPropagation(); location.hash = "#/paper/" + p.id; });
  foot.appendChild(readBtn);

  const citeBtn = A.el("button", { class: "btn sm", text: "📋 引用" });
  citeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    A.copyText(window.Cite.gbt7714(p)).then(ok => A.toast(ok ? "引用已复制" : "复制失败"));
  });
  foot.appendChild(citeBtn);

  if (window.Lib) {
    const fSel = A.el("select", { class: "card-folder", title: "放入文件夹" });
    fSel.appendChild(A.el("option", { value: "", text: "📁 未分类" }));
    for (const f of window.Lib.folders()) fSel.appendChild(A.el("option", { value: f.id, text: f.name }));
    fSel.value = window.Lib.folderOf(p.id);
    fSel.addEventListener("change", (e) => {
      e.stopPropagation();
      window.Lib.setPaperFolder(p.id, fSel.value);
      A.toast(fSel.value ? "已放入文件夹" : "已移出文件夹");
    });
    foot.appendChild(fSel);
  }

  const delBtn = A.el("button", { class: "btn sm", text: p.uploaded ? "🗑 删除" : "🗑 隐藏" });
  delBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (p.uploaded) {
      if (!confirm("确定删除这篇上传的论文吗？删除后不可恢复。")) return;
      try {
        await window.UpStore.removeByReaderId(p.id);
        const idx = (window.PAPERS || []).findIndex(x => x.id === p.id);
        if (idx >= 0) window.PAPERS.splice(idx, 1);
        A.toast("已删除");
        location.hash = "#/papers";
      } catch (err) { A.toast("删除失败：" + err.message); }
    } else {
      if (!confirm("确定隐藏这篇论文吗？可在「显示已隐藏」中恢复。")) return;
      window.App.hidePaper(p.id);
      A.toast("已隐藏");
    }
  });
  foot.appendChild(delBtn);

  card.appendChild(foot);
  return card;
}

// 显示已隐藏的内置论文（可恢复）
function renderHidden(view) {
  if (!window.App || !window.App.hidePaper) return;
  const all = window.__allPapers || [];
  const hidden = all.filter(p => window.Lib && window.Lib.isHidden(p.id));
  const btn = window.App.el("button", { class: "btn sm", text: "♻ 显示已隐藏（" + hidden.length + "）" });
  const box = window.App.el("div", { id: "hidden-box", style: "margin-top:16px;" });
  view.appendChild(btn);
  view.appendChild(box);
  btn.addEventListener("click", () => {
    box.innerHTML = "";
    if (!hidden.length) { box.appendChild(window.App.el("p", { class: "sub", text: "没有隐藏的论文。" })); return; }
    for (const p of hidden) {
      const row = window.App.el("div", { class: "search-hit" });
      row.appendChild(window.App.el("span", { class: "search-loc", text: (p.venue || "") + " " + (p.year || "") }));
      row.appendChild(window.App.el("span", { style: "font-size:13px;", text: p.title.slice(0, 60) + "…" }));
      const rest = window.App.el("button", { class: "btn sm", style: "margin-left:auto;", text: "↩ 恢复" });
      rest.addEventListener("click", () => { window.App.unhidePaper(p.id); });
      row.appendChild(rest);
      box.appendChild(row);
    }
  });
}
