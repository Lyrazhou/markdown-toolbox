import './style.css';
import { marked } from 'marked';
import hljs from 'highlight.js/lib/common';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { open, save as saveDialog } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';

type ViewMode = 'split' | 'editor' | 'preview';
type RecentDocument = { path: string; name: string; openedAt: number };

const VERSION = 'v261202A';
const AUTOSAVE_KEY = 'markdown-toolbox.autosave';
const RECENT_KEY = 'markdown-toolbox.recent';
const initialMarkdown = `# 欢迎使用 Markdown工具箱

这是正式开发中的桌面版工作区。左侧编辑，右侧实时预览。

## 支持的 Markdown

你可以使用 **粗体**、*斜体*、[链接](https://github.com)、行内代码 \`const app = 'Lyra'\`，也可以写任务清单：

- [x] 原生文件打开与保存
- [x] 实时 Markdown 渲染
- [x] 代码高亮与数学公式
- [ ] Mermaid 图形渲染
- [ ] 原生 DOCX 导出

### 代码高亮

\`\`\`rust
fn main() {
    println!("Hello, Lyra studio!");
}
\`\`\`

### 数学公式

$$ E = mc^2 $$

> 好的工具应该让内容更快抵达纸面，而不是让人迷失在设置里。
`;

let markdown = initialMarkdown;
let filename = '未命名文档.md';
let currentPath: string | undefined;
let viewMode: ViewMode = 'split';
let saved = true;
let autosaveTimer: number | undefined;
const app = document.querySelector<HTMLDivElement>('#app')!;

marked.setOptions({ gfm: true, breaks: true });

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]!));
}

function basename(path: string) {
  return path.split(/[\\/]/).pop() || path;
}

function getRecent(): RecentDocument[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as RecentDocument[]; } catch { return []; }
}

function rememberRecent(path: string, name: string) {
  const next = [{ path, name, openedAt: Date.now() }, ...getRecent().filter((item) => item.path !== path)].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

function renderMath(source: string) {
  const mathBlocks: string[] = [];
  const replaced = source.replace(/\$\$([\s\S]+?)\$\$/g, (_, expression: string) => {
    const index = mathBlocks.push(expression.trim()) - 1;
    return `\n<div class="math-placeholder" data-math="${index}"></div>\n`;
  });
  const parsed = marked.parse(replaced) as string;
  return parsed.replace(/<div class="math-placeholder" data-math="(\d+)"><\/div>/g, (_, index: string) => {
    try { return `<div class="math-block">${katex.renderToString(mathBlocks[Number(index)], { displayMode: true, throwOnError: false })}</div>`; }
    catch { return `<pre class="math-error">${escapeHtml(mathBlocks[Number(index)])}</pre>`; }
  });
}

marked.use({
  renderer: {
    code({ text, lang }) {
      const language = lang && hljs.getLanguage(lang) ? lang : '';
      const highlighted = language ? hljs.highlight(text, { language }).value : hljs.highlightAuto(text).value;
      const label = escapeHtml(lang || 'text');
      if (lang?.toLowerCase() === 'mermaid') return `<div class="mermaid-placeholder"><div class="mermaid-label">MERMAID</div><pre>${escapeHtml(text)}</pre><div class="mermaid-note">图形渲染模块接入中</div></div>`;
      return `<pre class="code-block"><div class="code-label">${label}</div><code class="hljs language-${escapeHtml(lang || 'text')}">${highlighted}</code></pre>`;
    },
    link({ href, title, tokens }) {
      const safeHref = escapeHtml(href || '#');
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return `<a href="${safeHref}"${titleAttr} target="_blank" rel="noreferrer">${this.parser.parseInline(tokens)}</a>`;
    }
  }
});

function renderMarkdown(source: string) {
  return renderMath(source);
}

function documentStats() {
  const words = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
  return `${markdown.length} 字符 · ${words} 词`;
}

function toast(message: string) {
  const node = document.querySelector<HTMLDivElement>('#toast');
  if (!node) return;
  node.textContent = message;
  node.classList.add('show');
  window.setTimeout(() => node.classList.remove('show'), 2400);
}

function updateAutosave() {
  window.clearTimeout(autosaveTimer);
  autosaveTimer = window.setTimeout(() => {
    if (!saved) localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ markdown, filename, currentPath, savedAt: Date.now() }));
  }, 900);
}

function downloadFile(content: string | Blob, name: string, type?: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function openDocument() {
  try {
    const selected = await open({ multiple: false, directory: false, filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'txt'] }] });
    if (typeof selected === 'string') {
      markdown = await readTextFile(selected); currentPath = selected; filename = basename(selected); saved = true; rememberRecent(selected, filename); render(); toast(`已打开 ${filename}`); return;
    }
  } catch { /* Browser preview fallback below. */ }
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.md,.markdown,.txt';
  input.onchange = () => { const file = input.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { markdown = String(reader.result); filename = file.name; currentPath = undefined; saved = true; render(); toast(`已打开 ${file.name}`); }; reader.readAsText(file); };
  input.click();
}

async function saveDocument(saveAs = false) {
  try {
    if (currentPath && !saveAs) { await writeTextFile(currentPath, markdown); saved = true; localStorage.removeItem(AUTOSAVE_KEY); render(); toast('文档已保存'); return; }
    const selected = await saveDialog({ defaultPath: filename, filters: [{ name: 'Markdown', extensions: ['md'] }] });
    if (typeof selected === 'string') { await writeTextFile(selected, markdown); currentPath = selected; filename = basename(selected); saved = true; rememberRecent(selected, filename); localStorage.removeItem(AUTOSAVE_KEY); render(); toast(`已保存 ${filename}`); return; }
  } catch { /* Browser preview fallback below. */ }
  downloadFile(markdown, filename.endsWith('.md') ? filename : `${filename}.md`, 'text/markdown;charset=utf-8'); saved = true; render(); toast('已下载 Markdown 文件');
}

function exportDocument(kind: string) {
  const base = filename.replace(/\.md$/i, '') || '未命名文档';
  const body = renderMarkdown(markdown);
  const style = `body{font-family:Microsoft YaHei,SimSun,Arial;max-width:820px;margin:48px auto;line-height:1.8;color:#243033}h1,h2,h3{color:#154d4d}pre{background:#eef3f2;padding:16px;overflow:auto}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd8d5;padding:8px 12px}.math-block{text-align:center;margin:20px 0}`;
  if (kind === 'html') downloadFile(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${escapeHtml(base)}</title><style>${style}</style><article>${body}</article></html>`, `${base}.html`, 'text/html;charset=utf-8');
  if (kind === 'word') downloadFile(`<!doctype html><html><head><meta charset="utf-8"><style>${style}</style></head><body>${body}</body></html>`, `${base}.doc`, 'application/msword');
  if (kind === 'pdf') { const printWindow = window.open('', '_blank'); if (!printWindow) { toast('请允许弹出窗口后再导出 PDF'); return; } printWindow.document.write(`<html><head><title>${escapeHtml(base)}</title><style>@page{size:A4;margin:18mm}${style}</style></head><body>${body}</body></html>`); printWindow.document.close(); printWindow.focus(); printWindow.print(); }
  document.querySelector('#export-menu')?.classList.remove('open');
}

function render() {
  app.innerHTML = `<div class="shell"><aside class="rail"><div class="brand-mark"><span></span><span></span><span></span><i></i></div><div class="rail-separator"></div><button class="rail-button active" title="写作"><span class="rail-icon">✎</span><small>写作</small></button><button class="rail-button" id="recent-btn" title="最近文件"><span class="rail-icon">▱</span><small>最近</small></button><button class="rail-button" title="设置"><span class="rail-icon">⚙</span><small>设置</small></button><div class="rail-bottom"><span class="status-dot"></span><small>就绪</small></div></aside><main class="main"><header class="topbar"><div class="doc-meta"><div class="doc-icon">M</div><div><div class="doc-name">${escapeHtml(filename)}</div><div class="doc-state"><span class="live-dot ${saved ? '' : 'unsaved'}"></span>${saved ? '已保存' : '有未保存修改'}</div></div></div><div class="top-actions"><button class="ghost-button" id="open-btn">打开文件 <kbd>Ctrl O</kbd></button><button class="ghost-button" id="save-btn">保存 <kbd>Ctrl S</kbd></button><button class="ghost-button" id="save-as-btn">另存为</button><button class="primary-button" id="export-btn">导出 <span>⌄</span></button></div></header><section class="workspace"><div class="workspace-head"><div class="breadcrumbs"><span>我的文档</span><b>/</b><strong>${escapeHtml(filename.replace(/\.md$/, ''))}</strong></div><div class="view-switcher"><button class="switch ${viewMode === 'editor' ? 'selected' : ''}" data-view="editor">编辑器</button><button class="switch ${viewMode === 'split' ? 'selected' : ''}" data-view="split">分栏</button><button class="switch ${viewMode === 'preview' ? 'selected' : ''}" data-view="preview">预览</button></div></div><div class="panels ${viewMode}"><section class="editor-panel"><div class="panel-label"><span>MARKDOWN</span><span class="panel-hint">正在编辑</span></div><textarea id="editor" spellcheck="false" aria-label="Markdown 编辑器">${escapeHtml(markdown)}</textarea><div class="editor-footer"><span>Markdown</span><span>UTF-8</span><span>换行：LF</span></div></section><section class="preview-panel"><div class="panel-label"><span>预览</span><span class="panel-hint">实时渲染</span></div><article class="paper">${renderMarkdown(markdown)}</article></section></div></section><footer class="statusbar"><div><span class="footer-brand">Markdown工具箱</span><span class="version">${VERSION}</span></div><div><span>${documentStats()}</span><span>Windows 桌面版</span></div></footer></main></div><div class="recent-popover" id="recent-popover"><div class="menu-title">最近打开</div>${getRecent().length ? getRecent().map((item) => `<button class="recent-item" data-recent-path="${escapeHtml(item.path)}"><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.path)}</small></button>`).join('') : '<div class="empty-recent">还没有最近打开的文档</div>'}</div><div class="export-menu" id="export-menu"><div class="menu-title">导出当前文档</div><button data-export="pdf"><span class="menu-symbol pdf">P</span><span><b>PDF 文档</b><small>打印级布局与中文字体</small></span></button><button data-export="word"><span class="menu-symbol word">W</span><span><b>Word 文档</b><small>兼容 Microsoft Word</small></span></button><button data-export="html"><span class="menu-symbol html">H</span><span><b>HTML 网页</b><small>保留预览样式</small></span></button></div><div class="toast" id="toast"></div>`;
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.addEventListener('click', () => { viewMode = button.dataset.view as ViewMode; render(); }));
  const editor = document.querySelector<HTMLTextAreaElement>('#editor');
  editor?.addEventListener('input', () => { markdown = editor.value; saved = false; const paper = document.querySelector('.paper'); if (paper) paper.innerHTML = renderMarkdown(markdown); const status = document.querySelector('.statusbar'); if (status) status.querySelector('div:last-child')!.innerHTML = `<span>${documentStats()}</span><span>Windows 桌面版</span>`; updateAutosave(); });
  document.querySelector('#open-btn')?.addEventListener('click', () => void openDocument());
  document.querySelector('#save-btn')?.addEventListener('click', () => void saveDocument());
  document.querySelector('#save-as-btn')?.addEventListener('click', () => void saveDocument(true));
  document.querySelector('#export-btn')?.addEventListener('click', () => document.querySelector('#export-menu')?.classList.toggle('open'));
  document.querySelector('#recent-btn')?.addEventListener('click', () => document.querySelector('#recent-popover')?.classList.toggle('open'));
  document.querySelectorAll<HTMLButtonElement>('[data-recent-path]').forEach((button) => button.addEventListener('click', async () => { try { const path = button.dataset.recentPath!; markdown = await readTextFile(path); currentPath = path; filename = basename(path); saved = true; rememberRecent(path, filename); render(); toast(`已打开 ${filename}`); } catch { toast('最近文件无法读取，可能已经移动或删除'); } }));
  document.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((button) => button.addEventListener('click', () => exportDocument(button.dataset.export!)));
  document.addEventListener('keydown', (event) => { if (!(event.ctrlKey || event.metaKey)) return; if (event.key.toLowerCase() === 's') { event.preventDefault(); void saveDocument(); } if (event.key.toLowerCase() === 'o') { event.preventDefault(); void openDocument(); } });
}

const recovered = localStorage.getItem(AUTOSAVE_KEY);
if (recovered) {
  try { const data = JSON.parse(recovered) as { markdown: string; filename: string; currentPath?: string }; markdown = data.markdown; filename = data.filename; currentPath = data.currentPath; saved = false; } catch { localStorage.removeItem(AUTOSAVE_KEY); }
}
render();
