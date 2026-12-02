const fs = require("node:fs");
const path = require("node:path");
const courses = require("./core-notebooks.json");
const base = path.resolve(__dirname, "../works/class-notes/core");
const escape = value => value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
const positions = [[13,19,74],[45,11,90],[73,16,62],[90,35,58],[28,36,65],[57,32,65],[12,62,64],[46,56,58],[75,56,74],[28,86,68],[57,85,63],[89,86,66],[68,73,66]];
const pageTotal = books => books.reduce((sum, book) => sum + book.pages, 0);
const header = (title,assets,stylesheet) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#060b15"><title>${title} · 光迹</title>
<link rel="stylesheet" href="${stylesheet}"><link rel="stylesheet" href="${assets}/deep-sky.css?v=orbit">
<script src="${assets}/sky-dust.js?v=orbit" defer></script></head>
<body><div class="deep-sky" aria-hidden="true"><canvas class="sky-particles"></canvas></div>`;
const courseLinks = courses.map(({id,title,texture,books},i) => {
  const [x,y,size] = positions[i];
  return `<a class="volume" href="archive/${id}/" style="--x:${x}%;--y:${y}%;--size:${size}px;--delay:-${(i*.7).toFixed(1)}s"><img src="../../../assets/starlight/${texture}.webp" width="${size}" height="${size}" alt=""><h2>${title}</h2><small>${books.length} 份</small></a>`;
}).join("\n");
const books = courses.flatMap(course => course.books);
fs.writeFileSync(path.join(base,"index.html"),header("专业核心","../../../assets","reading.css?v=archive")+ `
<nav><a href="../../../">光迹</a><a href="../">课堂笔记</a></nav>
<main><header><h1>专业核心</h1><div>${courses.length} 门课 · ${books.length} 份 · ${pageTotal(books)} 页</div></header>
<section class="volumes" aria-label="课程">${courseLinks}</section></main></body></html>\n`);

for (const {id,title,texture,books} of courses) {
  const rows = books.map(book => `<li><a href="${book.file}.read.html"><img src="../../../../../assets/starlight/${texture}.webp" alt=""><span>${escape(book.title)}</span><small>${book.pages} 页</small></a></li>`).join("\n");
  const view = header(title,"../../../../../assets","../../archive.css") + `
<nav><a href="../../">专业核心</a><a href="../../../../../">光迹</a></nav>
<main class="archive-course"><header><h1>${title}</h1><div>${books.length} 份 · ${pageTotal(books)} 页</div></header>
<ul class="archive-list">${rows}</ul></main></body></html>\n`;
  fs.writeFileSync(path.join(base,"archive",id,"index.html"),view);
}
