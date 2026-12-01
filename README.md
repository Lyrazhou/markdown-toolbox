# Markdown工具箱

一个面向 Windows 的轻量 Markdown 编辑、实时预览与导出工具。

> 天琴工作室（Lyra studio）出品 - 海舟（Lyrazhou）制作

当前版本：`v261201A`

## 当前原型

本仓库已经包含可运行的前端原型和 Tauri 2 桌面壳基础工程。原型支持编辑器、实时预览、编辑器/分栏/预览三种视图，Markdown 文件打开，保存状态反馈，以及 HTML、Word 兼容文档和 PDF 打印入口。

## 技术方案

项目采用 Rust + Tauri 2，前端使用原生 TypeScript/CSS。Windows 端使用系统 WebView2，不要求用户安装 Python、Node.js 或完整运行时。后续可在 Rust 层补充原生文件对话框、DOCX 生成、Windows 文件关联和安装器能力。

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
