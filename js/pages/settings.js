/* ===== 设置：大模型 API 配置 ===== */
window.Settings = (function () {
  "use strict";
  const A = window.App;

  function render(view) {
    view.innerHTML = "";
    const cfg = window.LLM.config();

    view.appendChild(A.el("h1", { class: "page-title", text: "设置 · 大模型 API" }));
    view.appendChild(A.el("p", { class: "sub", text: "用于「创新点 AI 提炼」「思路启发」等功能。支持任何 OpenAI 兼容接口（如 DeepSeek / Moonshot / 本地 Ollama）。API Key 仅保存在本机浏览器，不会上传。" }));

    const card = A.el("div", { class: "card", style: "max-width:640px;" });

    const fBase = field("API 地址 base_url", "https://api.deepseek.com/v1");
    fBase.input.value = cfg.base_url || "https://api.deepseek.com/v1";
    const fKey = field("API Key", "sk-…");
    fKey.input.type = "password";
    fKey.input.value = cfg.api_key || "";
    const fModel = field("模型 model", "deepseek-chat");
    fModel.input.value = cfg.model || "deepseek-chat";
    card.appendChild(fBase.row);
    card.appendChild(fKey.row);
    card.appendChild(fModel.row);

    // 深度思考开关
    const deepCb = A.el("input", { type: "checkbox" });
    deepCb.checked = !!cfg.deep;
    const deepRow = A.el("label", { class: "t-lock", style: "margin-bottom:14px;display:flex;align-items:center;" }, [
      deepCb,
      A.el("span", { text: "深度思考（AI 答疑 / 思路启发 / 精读批注更深入，回答更慢）" }),
    ]);
    card.appendChild(deepRow);

    const btns = A.el("div", { style: "display:flex;gap:10px;margin-top:14px;" });
    const saveBtn = A.el("button", { class: "btn primary", text: "保存配置" });
    const testBtn = A.el("button", { class: "btn", text: "测试连接" });
    const st = A.el("span", { class: "t-status" });
    btns.appendChild(saveBtn); btns.appendChild(testBtn); btns.appendChild(st);
    card.appendChild(btns);
    view.appendChild(card);

    const statusEl = A.el("p", { class: "sub", style: "margin-top:12px;" });
    view.appendChild(statusEl);
    function updateStatus() {
      const ok = window.LLM.hasConfig();
      statusEl.textContent = "当前状态：" + (ok ? "已配置" : "未配置") + (ok ? "（base_url=" + window.LLM.config().base_url + "，model=" + (window.LLM.config().model || "-") + "）" : "");
    }
    updateStatus();

    function saveNow() {
      window.LLM.save({
        base_url: fBase.input.value.trim(), api_key: fKey.input.value.trim(), model: fModel.input.value.trim(),
        deep: !!deepCb.checked,
      });
      updateStatus();
      A.toast("配置已保存");
    }
    saveBtn.addEventListener("click", saveNow);
    testBtn.addEventListener("click", async () => {
      saveNow();   // 先保存当前输入
      st.textContent = "测试中…";
      try {
        const models = await window.LLM.testConnection();
        st.textContent = "✓ 连接成功，可用模型：" + models.slice(0, 6).join(", ") + (models.length > 6 ? "…" : "");
      } catch (e) {
        st.textContent = "✗ " + e.message;
      }
    });
  }

  function field(label, placeholder) {
    const row = A.el("div", { style: "margin-bottom:14px;" });
    row.appendChild(A.el("label", { style: "display:block;font-size:13px;color:var(--ink-soft);margin-bottom:4px;", text: label }));
    const input = A.el("input", { type: "text", placeholder: placeholder, style: "width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:8px;font-size:14px;" });
    row.appendChild(input);
    return { row, input };
  }

  return { render };
})();
