/* ===== 论文库文件夹系统（存 localStorage，各人独立） ===== */
window.Lib = (function () {
  "use strict";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  };
  function folders() { return store.get("libFolders", []); }
  function saveFolders(fs) { store.set("libFolders", fs); }
  function paperFolders() { return store.get("paperFolders", {}); }

  function createFolder(name) {
    const fs = folders();
    const f = { id: "f" + Date.now(), name: String(name || "").trim() };
    if (!f.name) return null;
    fs.push(f);
    saveFolders(fs);
    return f;
  }
  function deleteFolder(fid) {
    saveFolders(folders().filter(f => f.id !== fid));
    const pf = paperFolders();
    for (const pid in pf) if (pf[pid] === fid) delete pf[pid];
    store.set("paperFolders", pf);
  }
  function renameFolder(fid, name) {
    const fs = folders();
    const f = fs.find(x => x.id === fid);
    if (f) { f.name = String(name || "").trim(); saveFolders(fs); }
  }
  function folderOf(pid) { return paperFolders()[pid] || ""; }
  function setPaperFolder(pid, fid) {
    const pf = paperFolders();
    if (fid) pf[pid] = fid; else delete pf[pid];
    store.set("paperFolders", pf);
  }

  return { folders, createFolder, deleteFolder, renameFolder, folderOf, setPaperFolder };
})();
