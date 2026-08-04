/* ===== 大模型客户端（OpenAI 兼容，如 DeepSeek） =====
   配置存 localStorage（本地使用，不上传任何服务器）。
   base_url 默认 https://api.deepseek.com/v1
*/
window.LLM = (function () {
  "use strict";

  function config() {
    try { return JSON.parse(localStorage.getItem("llmcfg") || "{}"); }
    catch (e) { return {}; }
  }
  function save(cfg) { localStorage.setItem("llmcfg", JSON.stringify(cfg)); }

  function hasConfig() {
    const c = config();
    return !!(c.base_url && c.api_key);
  }

  async function chat(messages, opts) {
    opts = opts || {};
    const cfg = config();
    if (!cfg.base_url || !cfg.api_key) throw new Error("未配置大模型 API，请先到「设置」填写");
    const url = cfg.base_url.replace(/\/+$/, "") + "/chat/completions";
    const body = {
      model: cfg.model || "deepseek-chat",
      messages: messages,
      temperature: opts.temperature != null ? opts.temperature : 0.3,
      max_tokens: opts.max_tokens || 2048,
    };
    if (opts.json) body.response_format = { type: "json_object" };
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + cfg.api_key },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const t = await r.text().catch(() => "");
      throw new Error("API " + r.status + (t ? " " + t.slice(0, 140) : ""));
    }
    const d = await r.json();
    const content = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
    return content || "";
  }

  async function testConnection() {
    const cfg = config();
    if (!cfg.base_url || !cfg.api_key) throw new Error("未配置");
    const url = cfg.base_url.replace(/\/+$/, "") + "/models";
    const r = await fetch(url, { headers: { "Authorization": "Bearer " + cfg.api_key } });
    if (!r.ok) throw new Error("连接失败 HTTP " + r.status);
    const d = await r.json();
    return (d.data || []).map(m => m.id).slice(0, 20);
  }

  return { config, save, hasConfig, chat, testConnection };
})();
