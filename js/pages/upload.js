/* ===== 拖拽上传 PDF：预览 → 确认 → 本地存储（IndexedDB） ===== */
window.UpStore = (function () {
  "use strict";
  let db = null;
  function open() {
    if (db) return Promise.resolve();
    return new Promise((res, rej) => {
      const req = indexedDB.open("paperuploads", 1);
      req.onupgradeneeded = e => { e.target.result.createObjectStore("uploads", { keyPath: "id" }); };
      req.onsuccess = e => { db = e.target.result; res(); };
      req.onerror = () => rej(req.error);
    });
  }
  return {
    async add(item) { await open(); return new Promise((res, rej) => { const tx = db.transaction("uploads", "readwrite"); tx.objectStore("uploads").put(item); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
    async all() { await open(); return new Promise((res, rej) => { const rq = db.transaction("uploads").objectStore("uploads").getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error); }); },
    async del(id) { await open(); return new Promise((res, rej) => { const tx = db.transaction("uploads", "readwrite"); tx.objectStore("uploads").delete(id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
    // 按已精读论文 id 删除对应上传项
    async removeByReaderId(rid) {
      const items = await this.all();
      const it = items.find(x => x.reader && x.reader.id === rid);
      if (it) await this.del(it.id);
    },
  };
})();

window.Uploads = (function () {
  "use strict";
  const A = window.App;
  let _listCb = null;   // 用于刷新列表

  function widget(container) {
    container.innerHTML = "";
    container.appendChild(A.el("h2", { text: "📤 上传 PDF（拖拽到此处）" }));
    container.appendChild(A.el("p", { class: "sub", text: "把论文 PDF 拖进下方区域，先预览确认，再点击「确认上传」存入本机。" }));

    const zone = A.el("div", { class: "upload-zone" });
    zone.appendChild(A.el("span", { class: "uz-icon", text: "⬆️" }));
    zone.appendChild(A.el("div", { class: "uz-text", text: "拖拽 PDF 到此处，或点击选择文件" }));
    const hiddenInput = A.el("input", { type: "file", accept: "application/pdf", style: "display:none;" });
    zone.appendChild(hiddenInput);
    container.appendChild(zone);

    const preview = A.el("div", { class: "upload-preview", hidden: true });
    container.appendChild(preview);

    const list = A.el("div", { class: "upload-list" });
    container.appendChild(list);

    zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("drag"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag"));
    zone.addEventListener("drop", e => {
      e.preventDefault(); zone.classList.remove("drag");
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f, preview, list);
    });
    zone.addEventListener("click", () => hiddenInput.click());
    hiddenInput.addEventListener("change", () => {
      const f = hiddenInput.files && hiddenInput.files[0];
      if (f) handleFile(f, preview, list);
      hiddenInput.value = "";
    });

    renderList(list);
    _listCb = () => renderList(list);
    if (window.Ingest) window.Ingest.onDone = () => renderList(list);
  }

  async function handleFile(file, preview, list) {
    preview.innerHTML = "";
    if (!/\.pdf$/i.test(file.name)) {
      preview.innerHTML = A.el("div", { class: "t-err", text: "请选择 PDF 文件。" }).outerHTML;
      preview.hidden = false;
      return;
    }
    preview.hidden = false;
    preview.appendChild(A.el("p", { class: "sub", text: "正在读取与预览…" }));

    try {
      const buf = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: buf }).promise;
      const pages = doc.numPages;
      // 第一页缩略图
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(1.6, 620 / base.width);
      const vp = page.getViewport({ scale });
      const canvas = A.el("canvas");
      canvas.width = vp.width; canvas.height = vp.height;
      canvas.style.maxWidth = "100%";
      await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
      // 首页文字片段
      const tc = await page.getTextContent();
      const text = tc.items.map(it => it.str).join(" ").slice(0, 600);

      preview.innerHTML = "";
      const info = A.el("div", { class: "up-info" });
      info.appendChild(A.el("div", { class: "up-fname", text: file.name }));
      info.appendChild(A.el("div", { class: "up-meta", text: "大小 " + (file.size / 1024).toFixed(0) + " KB · " + pages + " 页" }));
      info.appendChild(A.el("div", { class: "up-meta", text: "首页内容预览：" }));
      preview.appendChild(info);
      preview.appendChild(canvas);
      if (text) preview.appendChild(A.el("div", { class: "up-text", text: text + "…" }));

      const row = A.el("div", { class: "up-btns" });
      const confirm = A.el("button", { class: "btn primary", text: "✔ 确认上传" });
      const cancel = A.el("button", { class: "btn", text: "取消" });
      row.appendChild(confirm); row.appendChild(cancel);
      preview.appendChild(row);

      confirm.addEventListener("click", async () => {
        // 缩略图存小尺寸 dataURL；blob 保留供后续自动精读
        const thumb = canvas.toDataURL("image/jpeg", 0.6);
        await UpStore.add({
          id: Date.now(), name: file.name, size: file.size, pages,
          thumb, blob: file, ts: Date.now(), status: "待精读",
        });
        A.toast("已保存到「我的上传」");
        preview.innerHTML = "";
        preview.hidden = true;
        if (_listCb) _listCb();
      });
      cancel.addEventListener("click", () => { preview.innerHTML = ""; preview.hidden = true; });
    } catch (e) {
      preview.innerHTML = A.el("div", { class: "t-err", text: "无法解析该 PDF：" + e.message }).outerHTML;
    }
  }

  async function renderList(list) {
    const items = await UpStore.all();
    list.innerHTML = "";
    list.appendChild(A.el("h3", { style: "margin:18px 0 8px;font-size:15px;", text: "我的上传（" + items.length + "）" }));
    if (!items.length) {
      list.appendChild(A.el("p", { class: "sub", text: "还没有上传的 PDF。" }));
      return;
    }
    items.sort((a, b) => b.ts - a.ts);
    for (const it of items) {
      const row = A.el("div", { class: "up-row" });
      if (it.thumb) row.appendChild(A.el("img", { class: "up-thumb", src: it.thumb, alt: it.name }));
      const info = A.el("div", { style: "flex:1;min-width:0;" });
      info.appendChild(A.el("div", { class: "up-fname", text: it.name }));
      const job = window.Ingest ? window.Ingest.getStatus(it.id) : null;
      let statusText = "待精读";
      if (it.reader) statusText = "已精读";
      else if (job && job.status === "running") statusText = "精读中 " + job.progress + "%";
      else if (job && job.status === "failed") statusText = "精读失败";
      info.appendChild(A.el("div", { class: "up-meta", text: (it.size / 1024).toFixed(0) + " KB · " + it.pages + " 页 · " + fmt(it.ts) + " · 状态：" + statusText }));
      info.appendChild(A.el("div", { class: "up-meta", id: "up-prog-" + it.id, style: "color:var(--accent-2);" }));
      row.appendChild(info);
      const btns = A.el("div", { style: "display:flex;gap:8px;align-items:center;" });
      if (it.reader) {
        const go = A.el("button", { class: "btn sm primary", text: "📖 阅读精读" });
        go.addEventListener("click", () => { location.hash = "#/paper/" + it.reader.id; });
        btns.appendChild(go);
      } else if (!(job && job.status === "running")) {
        const ingest = A.el("button", { class: "btn sm", text: "✨ 开始精读" });
        ingest.addEventListener("click", async () => {
          if (!window.LLM || !window.LLM.hasConfig()) {
            A.toast("请先到「设置」配置大模型 API 再精读");
            alert("请先到「设置」页配置大模型 API（如 DeepSeek 的 base_url 和 Key），然后再点「开始精读」。");
            return;
          }
          ingest.disabled = true;
          try {
            await window.Ingest.start(it);
          } catch (e) {
            A.toast("精读失败：" + e.message);
          } finally {
            renderList(list);
          }
        });
        btns.appendChild(ingest);
      }
      const del = A.el("button", { class: "btn sm", text: "删除" });
      del.addEventListener("click", async () => {
        if (window.Ingest) window.Ingest.cancel(it.id);
        await UpStore.del(it.id);
        renderList(list);
      });
      btns.appendChild(del);
      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  function fmt(ts) {
    const d = new Date(ts);
    const p = n => (n < 10 ? "0" + n : n);
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  return { widget, render(view) { view.innerHTML = ""; view.appendChild(A.el("h1", { class: "page-title", text: "上传 PDF" })); widget(view); } };
})();
