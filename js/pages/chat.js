/* ===== AI 实时答疑：论文级问答聊天面板 =====
   基于当前论文的正文/方法自动检索相关段落作为上下文，
   回答尽量给出完整、分步骤的解答。需在「设置」配置大模型 API。
*/
window.ChatPanel = (function () {
  "use strict";
  const A = window.App;
  let panel = null;
  let msgs = [];       // [{role:'user'|'assistant', content}]

  function open(paper) {
    if (panel) close();
    msgs = [];
    panel = A.el("div", { class: "chat-panel" });
    panel.appendChild(A.el("div", { class: "chat-head" }, [
      A.el("span", { class: "chat-title", text: "🤖 AI 答疑 · " + paper.title.slice(0, 40) + "…" }),
      A.el("button", { class: "btn sm ghost", id: "chat-close", text: "✕" }),
    ]));
    const list = A.el("div", { class: "chat-msgs" });
    panel.appendChild(list);
    const quick = A.el("div", { class: "chat-quick no-print" });
    const q1 = A.el("button", { class: "btn sm", text: "这篇论文怎么做的？" });
    const q2 = A.el("button", { class: "btn sm", text: "核心创新点有哪些？" });
    const q3 = A.el("button", { class: "btn sm", text: "用的什么材料/方法？" });
    quick.appendChild(q1); quick.appendChild(q2); quick.appendChild(q3);
    panel.appendChild(quick);
    const inputRow = A.el("div", { class: "chat-input-row" });
    const ta = A.el("textarea", { class: "chat-input", placeholder: "问任何关于这篇论文的问题，如：PNIPAAm 是怎么合成的？…" });
    const send = A.el("button", { class: "btn primary", text: "发送" });
    inputRow.appendChild(ta);
    inputRow.appendChild(send);
    panel.appendChild(inputRow);

    document.body.appendChild(panel);
    panel.querySelector("#chat-close").addEventListener("click", close);
    send.addEventListener("click", () => ask(ta.value.trim(), ta, list));
    ta.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") ask(ta.value.trim(), ta, list); });
    q1.addEventListener("click", () => ask("这篇论文的整体思路和做法是什么？请给出完整的步骤。", ta, list));
    q2.addEventListener("click", () => ask("这篇论文的核心创新点有哪些？", ta, list));
    q3.addEventListener("click", () => ask("这篇论文用到了哪些材料、试剂和主要方法？", ta, list));

    say(list, "assistant", "你好！我是这篇论文的 AI 答疑助手。你可以问我：这篇论文是怎么做的？某个材料（如 PNIPAAm）是怎么合成的？结果说明了什么？我会尽量给出完整、分步骤的回答。");

    // 点击空白关闭
    setTimeout(() => panel.classList.add("open"), 10);
  }

  function close() {
    if (panel) { panel.remove(); panel = null; msgs = []; }
  }

  function say(list, role, text) {
    const bubble = A.el("div", { class: "chat-msg " + role });
    const label = A.el("div", { class: "chat-role", text: role === "user" ? "你" : "AI" });
    const body = A.el("div", { class: "chat-body" });
    if (role === "assistant") body.innerHTML = A.mdToHtml(text);
    else body.textContent = text;
    bubble.appendChild(label);
    bubble.appendChild(body);
    list.appendChild(bubble);
    list.scrollTop = list.scrollHeight;
  }

  // 在论文中检索与问题相关的段落（轻量关键词 + 中英双语匹配）
  function findRelevant(paper, q, n) {
    n = n || 4;
    const toks = String(q).toLowerCase().split(/[\W一-龥]+/).filter(w => w.length >= 3);
    const cjk = String(q).match(/[一-龥]{2,}/g) || [];
    const scored = (paper.blocks || []).filter(b => b.type === "paragraph").map(b => {
      const hay = (b.original + " " + b.zh).toLowerCase();
      let s = 0;
      for (const t of toks) if (hay.includes(t)) s += 2;
      for (const c of cjk) if (hay.includes(c.toLowerCase())) s += 2;
      return { b, s };
    });
    return scored.filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.b);
  }

  async function ask(q, ta, list) {
    if (!q) return;
    if (!window.LLM.hasConfig()) {
      say(list, "assistant", "未配置大模型 API。请先到 **设置** 页填写 base_url / API Key（支持 DeepSeek 等），再回来提问。");
      return;
    }
    ta.value = "";
    msgs.push({ role: "user", content: q });
    say(list, "user", q);
    const thinking = A.el("div", { class: "chat-msg assistant" });
    thinking.innerHTML = '<div class="chat-role">AI</div><div class="chat-body thinking">思考中…</div>';
    list.appendChild(thinking);
    list.scrollTop = list.scrollHeight;

    const relevant = findRelevant(window.ChatPanel._paper, q);
    const ctx = relevant.map(b => "【" + b.section + "｜" + b.id + "】" + b.original + "\n（译文）" + b.zh).join("\n\n");
    const system = [
      "你是一名论文答疑助手。以下是你所服务的论文信息。请用中文回答用户的问题。",
      "要求：",
      "1. 尽量给出**完整、分步骤**的解答（例如问到某材料/方法怎么做，请按 材料→步骤→关键点 展开）；",
      "2. 只依据提供的论文内容回答；论文未提及的部分，明确说『论文中未提及』，再给出基于常识的合理推测并注明是推测；",
      "3. 回答结构清晰，可用小标题、编号；不臆造数据。",
      "论文标题：" + window.ChatPanel._paper.title,
      "期刊/年份：" + (window.ChatPanel._paper.venue || "") + " / " + (window.ChatPanel._paper.year || ""),
    ].join("\n");

    try {
      const history = msgs.slice(-8);
      const messages = [{ role: "system", content: system }];
      for (const m of history) messages.push(m);
      messages.push({ role: "user", content: (ctx ? "【论文中相关的段落】\n" + ctx + "\n\n" : "") + "我的问题：" + q });
      const answer = await window.LLM.chat(messages, { max_tokens: 2000, temperature: 0.4 });
      msgs.push({ role: "assistant", content: answer });
      thinking.remove();
      say(list, "assistant", answer);
    } catch (e) {
      thinking.remove();
      say(list, "assistant", "AI 调用失败：" + e.message);
    }
  }

  return {
    open(paper) { window.ChatPanel._paper = paper; open(paper); },
    close,
  };
})();
