/* ===== 引用辅助（点6）：GB/T 7714 · BibTeX · RIS ===== */
window.Cite = (function () {
  "use strict";

  function cleanAuthor(raw) {
    return String(raw || "")
      .replace(/[†‡§*]/g, "")
      .replace(/[（(][^)）]*[)）]/g, "")
      .trim();
  }

  function parseAuthors(raw) {
    if (!raw) return [];
    const clean = cleanAuthor(raw);
    // 兼容 ", " 与 "; " 两种分隔，去掉结尾 "and "
    const parts = clean.split(/[,，;；、]+/).map(s => s.trim().replace(/^and\s+/i, ""));
    return parts.filter(Boolean);
  }

  function lastName(author) {
    const m = author.trim().match(/([A-Za-z一-龥]+)$/);
    return m ? m[1] : author;
  }

  // GB/T 7714-2015：作者. 题名[J]. 刊名, 年. DOI.
  function gbt7714(p) {
    const all = parseAuthors(p.authors);
    const shown = all.slice(0, 3).join(", ");
    const etc = all.length > 3 ? "等" : "";
    let s = `${shown}${etc}. ${p.title}[J]. ${p.venue || ""}, ${p.year || ""}.`;
    if (p.doi) s += ` DOI: ${p.doi}.`;
    return s;
  }

  // BibTeX
  function bibtex(p) {
    const all = parseAuthors(p.authors);
    const key = (lastName(all[0] || "") || "Unknown") + (p.year || "");
    const authors = all.map(a => {
      const parts = a.trim().split(/\s+/);
      if (parts.length >= 2 && /^[A-Z]/.test(a)) {
        const last = parts.pop().replace(/\.$/, "");
        return `${last}, ${parts.join(" ")}`;
      }
      return a;
    }).join(" and ");
    let s = `@article{${key},\n  title   = {${p.title}},\n  author  = {${authors}},\n  journal = {${p.venue || ""}},\n  year    = {${p.year || ""}}`;
    if (p.doi) s += `,\n  doi     = {${p.doi}}`;
    s += "\n}";
    return s;
  }

  // RIS
  function ris(p) {
    const lines = ["TY  - JOUR"];
    for (const a of parseAuthors(p.authors)) lines.push("AU  - " + a);
    lines.push("TI  - " + p.title);
    lines.push("JO  - " + (p.venue || ""));
    if (p.year) lines.push("PY  - " + p.year);
    if (p.doi) lines.push("DO  - " + p.doi);
    lines.push("ER  - ");
    return lines.join("\n");
  }

  function download(name, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  }

  return { parseAuthors, gbt7714, bibtex, ris, download };
})();
