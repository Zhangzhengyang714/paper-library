/* ===== 点4：文献翻译（在线 + 术语锁定） ===== */
window.Translator = (function () {
  "use strict";

  function hash(s) {
    let h = 0;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.abs(h);
  }

  // 检测文本中包含的术语（取自统一术语表 window.TERMS）
  function detectTerms(text) {
    const terms = window.TERMS || [];
    const lower = String(text || "").toLowerCase();
    const hit = [];
    for (const t of terms) {
      const term = (t.term || "").trim();
      if (term.length < 3) continue;
      if (lower.includes(term.toLowerCase())) hit.push(t);
      if (hit.length >= 24) break;
    }
    return hit;
  }

  function isChinese(text) { return /[一-鿿]/.test(text || ""); }
  function targetFor(text) { return isChinese(text) ? "en" : "zh-CN"; }
  function langpairFor(text) { return isChinese(text) ? "zh-CN|en" : "en|zh-CN"; }

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  // 语言源1：已配置的大模型（高质量，推荐）
  async function viaLLM(src, opts, terms) {
    const target = opts.target || targetFor(src);
    const tName = target === "en" ? "英文" : "中文";
    const glossary = (terms || []).slice(0, 30).map(t => t.term + " = " + (t.zh || "")).join("\n");
    const system = [
      "你是一位专业的中英互译专家。",
      "要求：只输出译文本身，不要任何解释、注释或前后缀；保持学术/技术语气；保留数字、单位、化学式、引文编号；",
      glossary ? "翻译时严格遵循以下术语表，使用标准译名：" + glossary : "（无术语表）",
    ].join("\n");
    const user = "请把下面的文本翻译成" + tName + "：\n" + src;
    return window.LLM.chat([{ role: "system", content: system }, { role: "user", content: user }],
      { temperature: 0.2, max_tokens: Math.max(2000, Math.ceil(src.length * 2.5)) });
  }

  // 语言源2：MyMemory 免费接口（无 key 时降级；质量不稳定，故用令牌锁定术语）
  async function viaMyMemory(src, langpair, terms, useZh) {
    const map = [];
    let s = String(src);
    for (let i = 0; i < (terms || []).length; i++) {
      const token = "[[T" + i + "]]";
      const re = new RegExp(escRe(terms[i].term), "gi");
      if (re.test(s)) {
        s = s.replace(re, token);
        map.push({ token, term: terms[i].term, zh: terms[i].zh });
      }
    }
    const url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(s)
      + "&langpair=" + encodeURIComponent(langpair);
    const r = await fetch(url);
    const d = await r.json();
    const res = d && d.responseData && d.responseData.translatedText;
    if (!res) return { text: "", source: "failed" };
    const out = res.replace(/\[\[\s*T(\d+)\s*\]\]/g, (_, idx) => {
      const m = map[Number(idx)];
      return m ? ((useZh && m.zh) ? m.zh : m.term) : "";
    });
    // 语言一致性校验：目标为英文却输出中文（或反之）→ 判定为垃圾结果，丢弃
    const targetEn = langpair.endsWith("|en");
    const bad = targetEn ? isChinese(out) : (!isChinese(out) && /[A-Za-z]{3,}/.test(out));
    if (bad) return { text: "", source: "failed" };
    return { text: out, source: "mymemory" };
  }

  // 语言一致性校验：目标为英文却输出中文（或目标为中文却输出英文）→ 判定为垃圾/失败结果
  function langOk(out, langpair) {
    const targetEn = langpair.endsWith("|en");
    if (targetEn) return !isChinese(out);
    return isChinese(out) || !/[A-Za-z]{3,}/.test(out);
  }

  // 主翻译：自动检测语言；优先大模型，其次 MyMemory；本地缓存（v2 作废旧缓存）
  async function translate(text, opts) {
    opts = opts || {};
    const lockTerms = opts.lockTerms !== false;
    const useZh = opts.useZh !== false;
    const src = String(text || "").trim();
    if (!src) return { text: "", source: "empty", locked: [] };
    const langpair = opts.langpair || langpairFor(src);
    const terms = lockTerms ? detectTerms(src) : [];
    const key = "tlv2:" + langpair + ":" + hash(src + "|" + terms.map(t => t.term + t.zh).join(","));

    let result = null;
    const cached = localStorage.getItem(key);
    if (cached) {
      try { result = JSON.parse(cached); } catch (e) { result = null; }
      if (result && result.text && !langOk(result.text, langpair)) result = null;   // 缓存里的垃圾也要丢弃
    }

    if (!result) {
      const useLLM = window.LLM && window.LLM.hasConfig();
      if (useLLM) {
        try {
          const out = await viaLLM(src, opts, terms);
          if (out && out.trim() && langOk(out.trim(), langpair)) result = { text: out.trim(), source: "llm" };
        } catch (e) { result = null; }
      }
      if (!result) {
        result = await viaMyMemory(src, langpair, terms, useZh);
      }
      if (result && result.text) localStorage.setItem(key, JSON.stringify(result));
    }
    if (!result || !result.text) result = { text: "", source: "failed", locked: [] };
    return { text: result.text, source: result.source, locked: terms };
  }

  return { translate, detectTerms, isChinese, targetFor, langpairFor };
})();

/* 翻译页 / 嵌入式翻译框 */
window.Translate = (function () {
  "use strict";
  const A = window.App;

  function form(container) {
    // 顶部：语言自动检测 + 术语选项 + API 提示
    const dirRow = A.el("div", { class: "t-dir" });
    const langBadge = A.el("span", { class: "t-lang", text: "🔄 自动检测语言" });
    dirRow.appendChild(langBadge);
    const lockWrap = A.el("label", { class: "t-lock" });
    const lockCb = A.el("input", { type: "checkbox", checked: "checked" });
    lockWrap.appendChild(lockCb);
    lockWrap.appendChild(A.el("span", { text: "锁定术语" }));
    const zhWrap = A.el("label", { class: "t-lock" });
    const zhCb = A.el("input", { type: "checkbox", checked: "checked" });
    zhWrap.appendChild(zhCb);
    zhWrap.appendChild(A.el("span", { text: "术语用统一译名" }));
    dirRow.appendChild(lockWrap);
    dirRow.appendChild(zhWrap);
    container.appendChild(dirRow);

    // 未配置大模型 API 的醒目提示
    const apiHint = A.el("div", { class: "t-apihint", hidden: true });
    apiHint.innerHTML = "⚠️ 未配置大模型 API，当前使用免费接口（翻译质量有限）。建议<a href='#/settings'>去「设置」</a>填写 API Key（如 DeepSeek）以获得高质量翻译。";
    container.appendChild(apiHint);
    function refreshApiHint() { apiHint.hidden = !!(window.LLM && window.LLM.hasConfig()); }
    refreshApiHint();

    // 输入
    const ta = A.el("textarea", { class: "t-input", placeholder: "输入或粘贴英文 / 中文段落，自动识别语言并实时翻译…" });
    container.appendChild(ta);

    const btnRow = A.el("div", { class: "t-btns" });
    const go = A.el("button", { class: "btn primary", text: "🔤 翻译" });
    const clear = A.el("button", { class: "btn", text: "清空" });
    const status = A.el("span", { class: "t-status" });
    btnRow.appendChild(go); btnRow.appendChild(clear); btnRow.appendChild(status);
    container.appendChild(btnRow);

    // 结果
    const out = A.el("div", { class: "t-out" });
    container.appendChild(out);

    async function run() {
      const text = ta.value.trim();
      if (!text) { out.innerHTML = ""; status.textContent = ""; return; }
      // 自动识别方向
      langBadge.textContent = Translator.isChinese(text) ? "中 → 英" : "英 → 中";
      status.textContent = "翻译中…";
      try {
        const r = await Translator.translate(text, { lockTerms: lockCb.checked, useZh: zhCb.checked });
        status.textContent = r.source === "llm" ? "（大模型）" : r.source === "mymemory" ? "（免费接口）" : "";
        renderResult(out, text, r);
      } catch (e) {
        status.textContent = "";
        out.innerHTML = "";
        out.appendChild(A.el("p", { class: "t-err", text: "翻译失败：" + e.message }));
      }
    }

    // 实时翻译（输入防抖）
    let timer = null;
    ta.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 600); });
    go.addEventListener("click", run);
    ta.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run(); });
    clear.addEventListener("click", () => { ta.value = ""; out.innerHTML = ""; status.textContent = ""; langBadge.textContent = "🔄 自动检测语言"; });
    return { run };
  }

  function renderResult(out, text, r) {
    out.innerHTML = "";
    if (!r.text) {
      out.appendChild(A.el("p", { class: "t-err", text: "翻译无结果，请检查网络或重试。" }));
      return;
    }
    if (r.locked && r.locked.length) {
      const chips = A.el("div", { class: "t-locked" });
      chips.appendChild(A.el("span", { class: "note-hint", text: "🔒 已锁定 " + r.locked.length + " 个术语：" }));
      for (const m of r.locked) chips.appendChild(A.el("span", { class: "tag", text: m.term + " → " + (m.zh || m.term) }));
      out.appendChild(chips);
    }
    const en = A.el("div", { class: "t-result" });
    en.appendChild(A.el("b", { text: "原文： " }));
    en.appendChild(document.createTextNode(text));
    const zh = A.el("div", { class: "t-result" });
    zh.appendChild(A.el("b", { text: "译文： " }));
    zh.appendChild(document.createTextNode(r.text));
    out.appendChild(en);
    out.appendChild(zh);
    const copy = A.el("button", { class: "btn sm", text: "复制译文" });
    copy.addEventListener("click", () => A.copyText(r.text).then(ok => A.toast(ok ? "已复制" : "复制失败")));
    out.appendChild(copy);
  }

  function render(view) {
    view.innerHTML = "";
    view.appendChild(A.el("h1", { class: "page-title", text: "文献翻译" }));
    view.appendChild(A.el("p", { class: "sub", text: "自动识别中英文并实时互译；含库内术语时自动统一译名。翻译结果本地缓存。" }));
    form(view);
  }

  // 供首页嵌入的精简翻译框
  function mount(container) {
    container.innerHTML = "";
    form(container);
  }

  return { render, mount };
})();
