/* ===== 点5：我的笔记（个人知识库） ===== */
window.Notes = (function () {
  "use strict";
  const A = window.App;

  function readNotes(pid) {
    try { return JSON.parse(localStorage.getItem("notes:" + pid) || "{}"); }
    catch (e) { return {}; }
  }

  function extractTags(text) {
    const m = String(text || "").match(/#([\w一-龥-]+)/g);
    return m ? [...new Set(m.map(x => x.slice(1)))] : [];
  }

  function fmt(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const p = n => (n < 10 ? "0" + n : n);
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function collect() {
    const papers = window.PAPERS || [];
    const items = [];
    for (const p of papers) {
      const notes = readNotes(p.id);
      for (const bid in notes) {
        const nv = notes[bid];
        const text = typeof nv === "string" ? nv : (nv && nv.text) || "";
        const ts = (nv && nv.ts) || 0;
        if (!text) continue;
        const block = (p.blocks || []).find(b => b.id === bid);
        items.push({
          pid: p.id, paper: p, bid, text, ts,
          tags: extractTags(text),
          section: block ? block.section : "",
          original: block ? block.original.slice(0, 90) : "",
        });
      }
    }
    items.sort((a, b) => b.ts - a.ts);
    return items;
  }

  function render(view) {
    view.innerHTML = "";
    const all = collect();
    view.appendChild(A.el("h1", { class: "page-title", text: "我的笔记 · " + all.length + " 条" }));

    if (!all.length) {
      view.appendChild(A.el("div", { class: "card sub" }, [
        A.el("p", { text: "还没有笔记。在任意论文的阅读器里，点击段落的「笔记」按钮开始记录。" }),
      ]));
      return;
    }

    // 筛选 + 导出工具条
    const bar = A.el("div", { class: "filterbar" });
    const selPaper = A.el("select");
    selPaper.appendChild(A.el("option", { value: "", text: "全部论文" }));
    const notedPids = [...new Set(all.map(x => x.pid))];
    for (const pid of notedPids) {
      const p = (window.PAPERS || []).find(x => x.id === pid);
      selPaper.appendChild(A.el("option", { value: pid, text: (p && p.title) || pid }));
    }
    const allTags = [...new Set(all.flatMap(x => x.tags))].sort();
    const selTag = A.el("select");
    selTag.appendChild(A.el("option", { value: "", text: "全部标签" }));
    for (const t of allTags) selTag.appendChild(A.el("option", { value: t, text: "#" + t }));

    const expMd = A.el("button", { class: "btn", text: "⬇ 导出 Markdown" });
    const expCsv = A.el("button", { class: "btn", text: "⬇ 导出 CSV" });

    bar.appendChild(selPaper);
    bar.appendChild(selTag);
    bar.appendChild(expMd);
    bar.appendChild(expCsv);
    view.appendChild(bar);

    const list = A.el("div", { id: "notes-list" });
    view.appendChild(list);

    function applyFilter() {
      list.innerHTML = "";
      const fp = selPaper.value, ft = selTag.value;
      const rows = all.filter(x => (!fp || x.pid === fp) && (!ft || x.tags.includes(ft)));
      if (!rows.length) {
        list.appendChild(A.el("p", { class: "sub", text: "没有符合条件的笔记。" }));
        return;
      }
      for (const it of rows) list.appendChild(noteCard(it));
    }

    selPaper.addEventListener("change", applyFilter);
    selTag.addEventListener("change", applyFilter);
    expMd.addEventListener("click", () => exportMd(all, selPaper.value, selTag.value));
    expCsv.addEventListener("click", () => exportCsv(all, selPaper.value, selTag.value));

    applyFilter();
  }

  function noteCard(it) {
    const card = A.el("div", { class: "card note-card" });
    const head = A.el("div", { class: "note-card-head" });
    const title = A.el("a", { href: "#/paper/" + it.pid + "?goto=" + it.bid, text: (it.paper && it.paper.title) || it.pid });
    head.appendChild(title);
    const loc = A.el("span", { class: "note-loc", text: (it.section ? it.section + " · " : "") + it.bid + (it.original ? " · 「" + it.original + "…」" : "") });
    head.appendChild(loc);
    card.appendChild(head);

    const body = A.el("div", { class: "note-body" });
    body.innerHTML = A.mdToHtml(it.text);
    card.appendChild(body);

    const foot = A.el("div", { class: "note-foot" });
    for (const t of it.tags) foot.appendChild(A.el("span", { class: "tag", text: "#" + t }));
    foot.appendChild(A.el("span", { class: "note-time", text: fmt(it.ts) }));
    const single = A.el("button", { class: "btn sm", text: "导出此条" });
    single.addEventListener("click", () => {
      const md = singleMd(it);
      window.Cite.download(it.pid + "-" + it.bid + ".md", md, "text/markdown;charset=utf-8");
      A.toast("已导出 Markdown");
    });
    foot.appendChild(single);
    card.appendChild(foot);
    return card;
  }

  function singleMd(it) {
    return "## " + (it.paper && it.paper.title) + "\n\n"
      + "> 定位：**" + (it.paper && it.paper.venue || "") + "**, " + (it.paper && it.paper.year || "") + " ｜ 章节：" + (it.section || "—") + " ｜ 段落：" + it.bid + "\n"
      + "> 标签：" + (it.tags.length ? it.tags.map(t => "#" + t).join(" ") : "—") + " ｜ 记录时间：" + fmt(it.ts) + "\n\n"
      + it.text + "\n";
  }

  function exportMd(all, fp, ft) {
    const rows = all.filter(x => (!fp || x.pid === fp) && (!ft || x.tags.includes(ft)));
    const groups = {};
    for (const it of rows) (groups[it.pid] = groups[it.pid] || []).push(it);
    let md = "# 我的笔记 · 高分子文献知识库\n\n";
    for (const pid in groups) {
      const p = (window.PAPERS || []).find(x => x.id === pid);
      md += "\n## " + (p && p.title) + "（" + (p && p.venue) + ", " + (p && p.year) + "）\n\n";
      for (const it of groups[pid]) md += singleMd(it) + "\n---\n";
    }
    window.Cite.download("我的笔记.md", md, "text/markdown;charset=utf-8");
    A.toast("已导出 " + rows.length + " 条笔记为 Markdown");
  }

  function exportCsv(all, fp, ft) {
    const rows = all.filter(x => (!fp || x.pid === fp) && (!ft || x.tags.includes(ft)));
    const esc = s => '"' + String(s == null ? "" : s).replace(/"/g, '""') + '"';
    let csv = "论文,章节,段落ID,标签,时间,笔记\n";
    for (const it of rows) {
      const p = it.paper;
      csv += [esc(p && p.title), esc(it.section), esc(it.bid), esc(it.tags.join(" ")), esc(fmt(it.ts)), esc(it.text)].join(",") + "\n";
    }
    window.Cite.download("我的笔记.csv", "﻿" + csv, "text/csv;charset=utf-8");
    A.toast("已导出 " + rows.length + " 条笔记为 CSV");
  }

  return { render };
})();
