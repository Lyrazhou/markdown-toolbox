# Markdown工具箱

一个面向 Windows 的轻量 Markdown 编辑、实时预览与导出工具。

> 天琴工作室（Lyra studio）出品 - 海舟（Lyrazhou）制作

当前版本：`v261206A`

## 当前开发状态

本仓库正在进行正式产品开发。当前已接入 Tauri 原生文件打开、保存、另存为、最近文件记录、自动保存、真实 Markdown 渲染、代码高亮、KaTeX 数学公式、深色/浅色皮肤、真正的 DOCX 导出、HTML 导出，以及基于 WebView2 的直接 PDF 文件导出；系统打印仍作为独立功能保留。深色皮肤下预览纸张同步使用深色纸面，而 PDF 与打印输出保持白底并保留标题、链接、代码高亮等颜色信息。现在可以将 `.md`/`.markdown` 文件直接拖入窗口打开，安装版会注册 Windows 文件关联并支持“打开方式”；分栏模式新增可拖动分隔线，双击分隔线可恢复 50/50。每次启动默认创建空白文档并采用平均分栏，但会记忆上次文件路径；Mermaid 图形仍在后续迭代中。

## 技术方案

项目采用 Rust + Tauri 2，前端使用 TypeScript/CSS、Marked、Highlight.js 和 KaTeX。Windows 端使用系统 WebView2，不要求用户安装 Python、Node.js 或完整运行时。文本文件读取和保存由 Rust 原生命令完成，避免文件关联或拖放路径受到 WebView 文件作用域限制。安装版负责注册 `.md`/`.markdown` 文件关联；绿色版不会自动修改系统关联，可在 Windows 的“打开方式”中手动选择程序。

## Windows 文件关联

安装版会注册 `.md` 和 `.markdown` 文件类型。安装完成后，双击 Markdown 文件即可用《Markdown工具箱》打开；也可以右键文件，选择“打开方式 → 选择其他应用 → Markdown工具箱”，并勾选“始终使用此应用”。如果系统仍保留旧的默认程序，重新执行一次上述“打开方式”选择即可刷新 Windows 的用户选择。

## 开发

```bash
pnpm install
pnpm dev
```

生产构建：

```bash
pnpm build
```

Tauri 开发和打包：

```bash
pnpm tauri dev
pnpm tauri build
```

Windows 发布建议同时产出 NSIS 安装包和绿色版目录。由于当前开发环境不是 Windows，最终安装包应在 Windows runner 或 Windows 本机执行 `pnpm tauri build`。

## 版本号

版本号遵循 `vYYMMDD字母`，例如 `v261201A`。每天从 A 开始，同一天的构建可递增为 B、C、D。
