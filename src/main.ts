import './style.css';

type ViewMode = 'split' | 'editor' | 'preview';

const initialMarkdown = `# 欢迎使用 Markdown工具箱

一个轻量、安静、专注于中文写作的 Markdown 工作台。

## 先写下你的想法

左侧编辑，右侧实时预览。你可以使用 **粗体**、*斜体*、
[链接](https://github.com) 和行内代码 \`const app = 'Lyra'\`。

> 好的工具应该让内容更快抵达纸面，而不是让人迷失在设置里。

### 今日清单

- [x] 编辑 Markdown
- [x] 实时渲染预览
- [ ] 导出 PDF 与 Word

| 格式 | 适用场景 |
| --- | --- |
| PDF | 打印、分享、归档 |
| Word | 继续编辑、协作 |
| HTML | 发布到网页 |


d:\nE = mc^2\n

\`\`\`rust
fn main() {
    println!("Hello, Lyra studio!");
}
\`\`\`


a graph:
\`\`\`mermaid
graph TD
  A[写作] --> B[预览]
  B --> C[导出]
\`\`\`
`;

let markdown = initialMarkdown;
let filename = '未命名文档.md';
let viewMode: ViewMode = 'split';
let saved = true;

const app = document.querySelector<HTMLDivElement>('#app')!;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]!));
}

function inline(text: string) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
}

function renderMarkdown(source: string) {
  const lines = source.replace(/\r/g, '').split('\n');
  const output: string[] = [];
  let inCode = false;
  let codeLanguage = '';
  let codeLines: string[] = [];
  let inList = false;
  let listType = '';
  let inQuote = false;
  let inTable = false;
  let tableHead = true;

  const closeList = () => { if (inList) { output.push(`</${listType}>`); inList = false; listType = ''; } };
  const closeQuote = () => { if (inQuote) { output.push('</blockquote>'); inQuote = false; } };

  for (const line of lines) {
    if (line.startsWith('```')) {
      if (!inCode) {
        closeList(); closeQuote(); inCode = true; codeLanguage = line.slice(3).trim(); codeLines = [];
      } else {
        const lang = codeLanguage || 'text';
        output.push(`<pre class="code-block"><div class="code-label">${escapeHtml(lang)}</div><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        inCode = false;
      }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }
    if (/^\s*$/.test(line)) { closeList(); closeQuote(); inTable = false; continue; }
    if (/^\|/.test(line)) {
      closeList(); closeQuote();
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) { inTable = true; tableHead = false; continue; }
      if (!inTable) { output.push('<table>'); inTable = true; tableHead = true; }
      output.push(`<tr>${cells.map((cell) => `<${tableHead ? 'th' : 'td'}>${inline(cell)}</${tableHead ? 'th' : 'td'}>`).join('')}</tr>`);
      tableHead = false; continue;
    }
    if (inTable) { output.push('</table>'); inTable = false; }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) { closeList(); closeQuote(); const level = heading[1].length; output.push(`<h${level}>${inline(heading[2])}</h${level}>`); continue; }
    if (/^>\s?/.test(line)) { closeList(); if (!inQuote) { output.push('<blockquote>'); inQuote = true; } output.push(`<p>${inline(line.replace(/^>\s?/, ''))}</p>`); continue; }
    const bullet = line.match(/^\s*[-*+]\s+(?:\[([ xX])\]\s+)?(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (bullet || ordered) {
      closeQuote(); const orderedList = Boolean(ordered); const nextType = orderedList ? 'ol' : 'ul';
      if (!inList || listType !== nextType) { closeList(); output.push(`<${nextType}>`); inList = true; listType = nextType; }
      const match = bullet ?? ordered!; const checked = bullet?.[1];
      output.push(`<li>${checked ? `<span class="task ${checked.toLowerCase() === 'x' ? 'done' : ''}">${checked.toLowerCase() === 'x' ? '✓' : ''}</span>` : ''}${inline(match[2] ?? match[1])}</li>`); continue;
    }
    if (/^---+$/.test(line.trim())) { closeList(); closeQuote(); output.push('<hr>'); continue; }
    output.push(`<p>${inline(line)}</p>`);
  }
  closeList(); closeQuote(); if (inTable) output.push('</table>');
  return output.join('');
}

function documentStats() {
  const words = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
  return `${markdown.length} 字符 · ${words} 词`;
}

function render() {
  app.innerHTML = `
    <div class="shell">
      <aside class="rail">
        <div class="brand-mark"><span></span><span></span><span></span><i></i></div>
        <div class="rail-separator"></div>
        <button class="rail-button active" title="写作"><span class="rail-icon">✎</span><small>写作</small></button>
        <button class="rail-button" title="文件"><span class="rail-icon">▱</span><small>文件</small></button>
        <button class="rail-button" title="设置"><span class="rail-icon">⚙</span><small>设置</small></button>
        <div class="rail-bottom"><span class="status-dot"></span><small>就绪</small></div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="doc-meta"><div class="doc-icon">M</div><div><div class="doc-name">${escapeHtml(filename)}</div><div class="doc-state"><span class="live-dot ${saved ? '' : 'unsaved'}"></span>${saved ? '已保存至本地' : '有未保存修改'}</div></div></div>
          <div class="top-actions"><button class="ghost-button" id="open-btn">打开文件 <kbd>Ctrl O</kbd></button><button class="ghost-button" id="save-btn">保存 <kbd>Ctrl S</kbd></button><button class="primary-button" id="export-btn">导出 <span>⌄</span></button></div>
        </header>
        <section class="workspace">
          <div class="workspace-head"><div class="breadcrumbs"><span>我的文档</span><b>/</b><strong>${escapeHtml(filename.replace(/\.md$/, ''))}</strong></div><div class="view-switcher"><button class="switch ${viewMode === 'editor' ? 'selected' : ''}" data-view="editor">编辑器</button><button class="switch ${viewMode === 'split' ? 'selected' : ''}" data-view="split">分栏</button><button class="switch ${viewMode === 'preview' ? 'selected' : ''}" data-view="preview">预览</button></div></div>
          <div class="panels ${viewMode}">
            <section class="editor-panel"><div class="panel-label"><span>MARKDOWN</span><span class="panel-hint">正在编辑</span></div><textarea id="editor" spellcheck="false" aria-label="Markdown 编辑器">${escapeHtml(markdown)}</textarea><div class="editor-footer"><span>Markdown</span><span>UTF-8</span><span>换行：LF</span></div></section>
            <section class="preview-panel"><div class="panel-label"><span>预览</span><span class="panel-hint">实时渲染</span></div><article class="paper">${renderMarkdown(markdown)}</article></section>
          </div>
        </section>
        <footer class="statusbar"><div><span class="footer-brand">Markdown工具箱</span><span class="version">v261201A</span></div><div><span>${documentStats()}</span><span>Windows 桌面版</span></div></footer>
      </main>
    </div>
    <div class="export-menu" id="export-menu"><div class="menu-title">导出当前文档</div><button data-export="pdf"><span class="menu-symbol pdf">P</span><span><b>PDF 文档</b><small>打印级布局与中文字体</small></span></button><button data-export="word"><span class="menu-symbol word">W</span><span><b>Word 文档</b><small>兼容 Microsoft Word</small></span></button><button data-export="html"><span class="menu-symbol html">H</span><span><b>HTML 网页</b><small>保留预览样式</small></span></button></div>
    <div class="toast" id="toast"></div>`;
  bindEvents();
}

function toast(message: string) { const node = document.querySelector<HTMLDivElement>('#toast')!; node.textContent = message; node.classList.add('show'); window.setTimeout(() => node.classList.remove('show'), 2200); }
function downloadFile(content: string, name: string, type: string) { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); }
function exportDocument(kind: string) {
  const base = filename.replace(/\.md$/i, '') || '未命名文档';
  const body = renderMarkdown(markdown);
  if (kind === 'html') downloadFile(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${base}</title><style>body{font-family:Microsoft YaHei,Arial;max-width:820px;margin:48px auto;line-height:1.8;color:#243033}pre{background:#eef3f2;padding:16px}table{border-collapse:collapse}td,th{border:1px solid #ccd8d5;padding:8px 12px}</style><article>${body}</article></html>`, `${base}.html`, 'text/html;charset=utf-8');
  if (kind === 'word') downloadFile(`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Microsoft YaHei,SimSun;line-height:1.8}h1{color:#154d4d}table{border-collapse:collapse}td,th{border:1px solid #999;padding:6px 10px}pre{background:#f0f2f2;padding:12px}</style></head><body>${body}</body></html>`, `${base}.doc`, 'application/msword');
  if (kind === 'pdf') { const printWindow = window.open('', '_blank'); if (!printWindow) { toast('请允许弹出窗口后再导出 PDF'); return; } printWindow.document.write(`<html><head><title>${base}</title><style>@page{size:A4;margin:18mm}body{font-family:Microsoft YaHei,SimSun;line-height:1.8;color:#243033}h1{color:#154d4d}pre{background:#f0f2f2;padding:12px}table{border-collapse:collapse}td,th{border:1px solid #999;padding:6px 10px}</style></head><body>${body}</body></html>`); printWindow.document.close(); printWindow.focus(); printWindow.print(); }
  document.querySelector('#export-menu')?.classList.remove('open');
}

function bindEvents() {
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.addEventListener('click', () => { viewMode = button.dataset.view as ViewMode; render(); }));
  const editor = document.querySelector<HTMLTextAreaElement>('#editor');
  editor?.addEventListener('input', () => { markdown = editor.value; saved = false; document.querySelector('.paper')!.innerHTML = renderMarkdown(markdown); document.querySelector('.statusbar')!.innerHTML = `<div><span class="footer-brand">Markdown工具箱</span><span class="version">v261201A</span></div><div><span>${documentStats()}</span><span>Windows 桌面版</span></div>`; });
  document.querySelector('#save-btn')?.addEventListener('click', () => { saved = true; render(); toast('文档已保存'); });
  document.querySelector('#open-btn')?.addEventListener('click', () => { const input = document.createElement('input'); input.type = 'file'; input.accept = '.md,.markdown,.txt'; input.onchange = () => { const file = input.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { markdown = String(reader.result); filename = file.name; saved = true; render(); toast(`已打开 ${file.name}`); }; reader.readAsText(file); }; input.click(); });
  document.querySelector('#export-btn')?.addEventListener('click', () => document.querySelector('#export-menu')?.classList.toggle('open'));
  document.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((button) => button.addEventListener('click', () => exportDocument(button.dataset.export!)));
  document.addEventListener('keydown', (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); saved = true; render(); toast('文档已保存'); } if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o') { event.preventDefault(); document.querySelector<HTMLButtonElement>('#open-btn')?.click(); } });
}

render();
