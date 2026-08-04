文献翻译 · 精读 · 知识库（纯静态版）
===================================

【本机直接使用】
  双击 index.html 即可在浏览器打开（离线可用）。

【部署到公网（任何网络都能访问）】
  把本文件夹的所有内容上传到任一静态托管，例如：
  1. GitHub Pages：把内容推送到仓库的 gh-pages 分支，或用 Actions 部署；
     项目地址 https://github.com/<你的用户名>/<仓库名>  →  Settings → Pages
  2. Gitee Pages（国内快）：Gitee 仓库 → 服务 → Gitee Pages 一键部署；
  3. Netlify Drop：打开 app.netlify.com/drop 把本文件夹拖进去即得网址。

【功能说明】
  · 翻译 / 自动精读 / AI 答疑：需在「设置」填写你自己的大模型 API（如 DeepSeek），
    配置只存各自浏览器的 localStorage，不会上传。
  · 上传的 PDF 与精读结果存在浏览器本地（IndexedDB），仅当前设备可见。
  · 大模型调用需浏览器能访问对应 API（部分地区需代理）。
===================================
更多见 README.md（站点源码目录）。
