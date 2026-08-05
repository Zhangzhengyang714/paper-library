/* ===== 高分子文献知识库 · 应用骨架 ===== */
(function () {
  "use strict";

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        if (k === "class") node.className = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      }
    }
    if (children != null) {
      const arr = Array.isArray(children) ? children : [children];
      for (const c of arr) {
        if (c == null) continue;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast";
      t.style.cssText = "position:fixed;bottom:28px;left:50%;transform:translateX(-50%);background:#1f2937;color:#fff;padding:9px 18px;border-radius:24px;font-size:14px;z-index:999;box-shadow:0 4px 16px rgba(0,0,0,.25);transition:opacity .3s;";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = "1";
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.style.opacity = "0"; }, 1600);
  }

  // KaTeX 公式渲染（$...$ / $$...$$）；无 KaTeX 时保持原样
  function renderMathIn(container) {
    if (!container) return;
    if (window.renderMathInElement) {
      try {
        renderMathInElement(container, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
          ],
          throwOnError: false,
        });
      } catch (e) { /* 忽略单个公式错误 */ }
    }
  }

  function mdToHtml(md) {
    if (window.marked) {
      try { return marked.parse(md || ""); } catch (e) { /* fallthrough */ }
    }
    return "<pre>" + escapeHtml(md || "") + "</pre>";
  }

  // ---- 路由 ----
  const ROUTES = {
    "home": "Home", "papers": "Papers", "paper": "Reader", "notes": "Notes",
    "insights": "Insights", "settings": "Settings",
    "terms": "Terms", "ideas": "Ideas",
  };

  function route() {
    const h = location.hash || "#/home";
    const m = h.match(/#\/([a-z-]+)(?:\/([^/]+))?/);
    const name = (m && m[1]) || "home";
    let param = (m && m[2]) || null;
    if (param) param = param.split("?")[0];   // 去掉 ?goto= 等查询
    const view = document.getElementById("view");

    document.querySelectorAll("#topnav nav a").forEach(a =>
      a.classList.toggle("active", a.dataset.nav === name));
    syncAdvisorNav();

    // 导师入口：点击滚动到首页 advisor 区块
    const advLink = document.getElementById("nav-advisor");
    if (advLink) {
      advLink.onclick = () => {
        setTimeout(() => {
          const a = document.getElementById("advisor");
          if (a) a.scrollIntoView({ behavior: "smooth" });
        }, 80);
      };
    }

    const page = ROUTES[name] ? window[ROUTES[name]] : null;
    if (page && typeof page.render === "function") {
      page.render(view, param);
    } else {
      placeholder(view, name);
    }
  }

  function placeholder(view, name) {
    const labels = {};
    view.innerHTML = "";
    view.appendChild(el("div", { class: "placeholder" }, [
      el("h2", { text: labels[name] || name }),
      el("p", { text: "此功能正在开发中，将在后续版本上线。" }),
    ]));
  }

  // 根据是否有导师内容，显示/隐藏导航"导师"入口
  function syncAdvisorNav() {
    const link = document.getElementById("nav-advisor");
    if (!link) return;
    const has = !!(window.ADVISORS_MD && window.ADVISORS_MD.trim());
    link.style.display = has ? "" : "none";
    // 无导师内容时，主页 hero 不用滚到 advisor
  }

  function detectMode() {
    const b = document.getElementById("mode-badge");
    if (!b) return;
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    fetch("api/health", { method: "GET" })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(() => { b.textContent = "本地版 · 后端正常"; })
      .catch(() => { b.textContent = local ? "本地版 · 后端未启动" : "线上站点"; });
  }

  window.App = {
    escapeHtml, el, copyText, toast, renderMathIn, mdToHtml, route, detectMode,
    hidePaper, unhidePaper, applyHidden,
  };

  window.addEventListener("hashchange", route);

  // 捕获全部论文（内置 + 上传），按"隐藏"过滤
  function applyHidden() {
    if (window.__allPapers) {
      window.PAPERS = window.__allPapers.filter(p => !(window.Lib && window.Lib.isHidden(p.id)));
    }
  }
  // 隐藏 / 恢复 内置论文
  function hidePaper(pid) {
    if (window.Lib) window.Lib.toggleHidden(pid, true);
    applyHidden(); route();
  }
  function unhidePaper(pid) {
    if (window.Lib) window.Lib.toggleHidden(pid, false);
    applyHidden(); route();
  }

  // 初始化：先渲染首屏，再异步合并上传文献 + 应用隐藏（不阻塞）
  async function bootstrap() {
    route(); detectMode(); syncAdvisorNav();
    try {
      if (!window.__allPapers) {
        window.__allPapers = (window.PAPERS || []).slice();   // 内置（来自 data.js）
        if (window.UpStore) {
          const ups = await window.UpStore.all();
          const readers = (ups || []).filter(u => u.reader).map(u => u.reader);
          for (const r of readers) {
            if (!window.__allPapers.find(p => p.id === r.id)) window.__allPapers.push(r);
          }
          // 上传论文术语合并进统一术语库
          if (Array.isArray(window.TERMS)) {
            const known = new Set(window.TERMS.map(t => t.term.toLowerCase()));
            for (const r of readers) {
              for (const g of (r.glossary || [])) {
                const k = String(g.term || "").toLowerCase();
                if (k && !known.has(k)) { known.add(k); window.TERMS.push({ term: g.term, zh: g.zh, papers: [r.id], notes: {}, conflict: false }); }
              }
            }
          }
        }
      }
      applyHidden();
      route();   // 重新渲染以纳入上传文献 / 应用隐藏
    } catch (e) { /* 忽略 IndexedDB 不可用 */ }
  }
  document.addEventListener("DOMContentLoaded", bootstrap);
})();
