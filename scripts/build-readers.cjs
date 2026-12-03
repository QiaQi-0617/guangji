const fs = require("node:fs");
const path = require("node:path");
const {projects} = require("../projects.js");
const catalogue = require("../works/catalogue.json");
const titles = require("./notebook-titles.json");
const readingLink = require("./reading-link.cjs");
const root = path.join(__dirname, "..");
const books = Object.entries(titles).map(([file, title]) => ({file, title, back: "./", backLabel: "返回课程"}));
for (const project of projects) {
  for (const {file} of catalogue[project.id]) {
    if (file.endsWith(".pdf")) books.push({file, title:project.title, back:"../../projects/" + project.id + "/", backLabel:"返回项目"});
  }
}
for (const course of require("./core-notebooks.json")) {
  for (const book of course.books) {
    books.push({file:"works/class-notes/core/archive/" + course.id + "/" + book.file + ".pdf",
      title:book.title, back:"./", backLabel:course.title});
  }
}
const escape = value => value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
for (const {file,title,back,backLabel} of books) {
  const directory = path.posix.dirname(file);
  const assets = path.posix.relative(directory, "assets");
  const reader = path.posix.relative(directory, "works/reading");
  fs.accessSync(path.join(root, file));
  const transition = directory === "works/class-notes/core" ? "course-" + path.posix.basename(file, ".pdf") : "none";
  const html = `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#060b15"><title>${escape(title)} · 光迹</title>
<link rel="stylesheet" href="${reader}/book.css?v=orbit"><link rel="stylesheet" href="${assets}/deep-sky.css?v=world">
<script type="module" src="${reader}/book.mjs?v=orbit"></script></head>
<body><div class="deep-sky" aria-hidden="true"></div><main>
<nav><a href="${back}">${backLabel}</a><a id="original" href="${path.posix.basename(file)}">PDF</a></nav>
<h1 class="reading-title" style="--course-transition:${transition}">${escape(title)}</h1>
<div class="pager" hidden><button type="button" id="previous">上一页</button><input id="page-number" aria-label="跳到页码" type="number" min="1" value="1" inputmode="numeric"><span id="total-pages" aria-hidden="true"></span><output aria-live="polite"></output><button type="button" id="next">下一页</button></div>
<p id="status" role="status">正在载入原页…</p><noscript><p>请使用上方的「PDF」阅读。</p></noscript>
<figure></figure></main></body></html>\n`;
  fs.writeFileSync(path.join(root, readingLink(file)), html);
}
