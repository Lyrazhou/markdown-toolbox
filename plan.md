# Markdown工具箱 实现计划

## 产品定位
面向 Windows 的轻量 Markdown 编辑、预览与导出工具。产品名：Markdown工具箱；首版版本号：v261201A；开发信息：天琴工作室（Lyra studio）出品 - 海舟（Lyrazhou）制作。

## 技术决策
- 桌面壳：Rust + Tauri 2，利用 Windows WebView2，用户无需安装 Python、Node.js 或完整运行时。
- 前端：原生 TypeScript/CSS，尽量减少依赖与安装包体积。
- 预览：Markdown 渲染为 HTML，支持标题、段落、强调、链接、引用、列表、代码块、表格、任务列表、数学公式占位与 Mermaid fenced block。
- 导出：HTML 直接导出；PDF 走 WebView2 打印/系统打印；Word 首版导出兼容 Word 打开的 HTML 文档，后续升级为原生 DOCX。
- 文件能力：打开/保存 Markdown，拖放文件，实时预览，编辑器/预览/分屏三模式。

## 设计
备选风格：
1. 深色开发者工作台（0.07）：高密度、强对比、适合代码和长文档。
2. 纸张与墨色编辑室（0.06）：温暖、沉浸、适合写作。
3. 青灰技术书桌（0.05）：克制、专业、兼顾编辑与阅读。

选定：**青灰技术书桌**。

- Design Movement：现代桌面生产力工具，融合 IDE 的信息密度与出版软件的纸张预览感。
- Core Principles：清晰分区、低干扰编辑、即时反馈、中文优先。
- Color Philosophy：深青灰承载工具感，暖白纸面承载阅读感，蓝绿色作为“正在发生”的强调色。
- Layout Paradigm：左侧窄工具轨道 + 顶部文档栏 + 中央工作区；编辑和预览以可切换工作模式呈现，不做拥挤的多卡片仪表盘。
- Signature Elements：细线纸张网格、蓝绿色光标/状态点、右下角字数与保存状态胶囊。
- Interaction Philosophy：所有操作尽量在当前工作区完成，状态可见、反馈短促，不用弹窗打断写作。
- Animation：视图切换 160ms 淡入滑动；保存状态由亮点转为静默；预览更新采用轻微 opacity 过渡。
- Typography System：界面优先使用 Segoe UI / Microsoft YaHei；正文预览使用 Georgia + Microsoft YaHei；代码使用 Cascadia Code / Consolas。
- Brand Essence：一个不打扰写作者、却能把 Markdown 送到 PDF 和 Word 的 Windows 工具。气质：克制、可靠、灵活。
- Brand Voice：标题简洁；按钮使用“打开文件”“保存文档”“导出 PDF”，避免泛化的“开始使用”。
- Wordmark & Logo：以四条横线组成的 Markdown 文档页，右下角嵌入青绿色菱形光标。
- Signature Brand Color：#69D5C5。

## 项目结构
- `src/`：前端界面、Markdown 渲染、导出和状态管理。
- `src-tauri/`：Tauri 壳与后续 Rust 原生能力。
- `public/`：静态图标与路由元数据。
- `plan.md`：实现与设计决策。
- `TODO.md`：按用户需求拆分的交付结果。

## 分阶段
1. 首版原型：界面、实时 Markdown 预览、三视图、打开/保存、HTML/Word 兼容导出、PDF 打印入口。
2. 桌面集成：Tauri 文件对话框、WebView2 打印、Windows 文件关联与拖放。
3. 文档增强：原生 DOCX、Mermaid 图形渲染、LaTeX 数学公式、代码高亮与中文字体嵌入。
4. 发布：Windows 安装包与绿色版、版本号自动化、GitHub Actions。
