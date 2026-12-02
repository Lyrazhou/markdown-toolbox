# Markdown工具箱 TODO

- [x] 采用 Rust + Tauri 作为 Windows 桌面技术方案，运行时接受 WebView2 依赖，避免要求用户安装 Python 或完整 runtime。
- [x] 提供 Markdown 编辑、修改与实时渲染预览。
- [x] 提供编辑器模式、实时预览模式和左右分栏模式，并可切换。
- [x] 支持直接导出 PDF 文件（WebView2 PrintToPdf，无需打印机或虚拟打印机）、真正的 Word `.docx` 和 HTML；系统打印作为独立功能保留。
- [x] 支持数学公式；当前已接入 KaTeX 渲染。
- [ ] 有条件时支持 Mermaid 图表；首版识别 Mermaid fenced block，后续接入渲染引擎。
- [x] 支持常见编程语言代码高亮样式。
- [ ] 优化中文字体与中文排版，包括宋体、黑体、微软雅黑、仿宋等系统字体。
- [x] 同时提供 `.exe` 安装程序与绿色免安装压缩包。
- [x] 提供可持久化的深色/浅色皮肤切换；深色皮肤下预览纸张同步为深色，PDF/打印保持白底并保留标题、链接、代码高亮等颜色。
- [x] 每次启动新建空白 Markdown 文档，并记忆上次打开/保存路径。
- [x] 产品名为“Markdown工具箱”。
- [x] 版本号按 `vYYMMDD字母` 编写，每天从 A 开始，例如 `v261201A`。
- [x] 显示开发信息：“天琴工作室（Lyra studio）出品 - 海舟（Lyrazhou）制作”。
- [x] GitHub 仓库使用 `markdown-toolbox`，已接入用户创建的仓库。
