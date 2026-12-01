const fs = require("node:fs");
const path = require("node:path");
const { categories, projects } = require("../projects.js");
const files = require("../works/catalogue.json");

const names = {
  lens: "引力透镜", convection: "热对流", "electro-optic": "电光效应", beta: "β 粒子", tem: "电镜标定", "optical-pumping": "光泵浦",
  siln: "Si–LN 光子计算", "diamond-gan": "金刚石–GaN", tfln: "薄膜铌酸锂",
  papers: "Aurora Papers", qingli: "青历", attention: "执行支持", "home-menu": "家庭点菜", "latex-preview": "LaTeX 预览", vscode: "VS Code",
  "pku-report": "实验报告模板", quantum: "量子力学", lithography: "光刻机", slides: "Slide Maker", functions: "函数与方程", "literature-search": "文献检索"
};
// Coordinates are percentages within each constellation. Edges follow project order within its field.
const charts = [
  { stars: [[39,38],[13,60],[56,75],[77,44],[69,10],[27,5]], lines: [[1,0,2,3,4],[0,5]] },
  { stars: [[46,36],[16,66],[79,12]], lines: [[1,0,2]] },
  { stars: [[23,22],[53,11],[77,35],[61,75],[31,67],[8,84]], lines: [[0,1,2,3,4,5],[4,0]] },
  { stars: [[14,51],[41,28],[62,9],[81,50],[59,74],[31,85]], lines: [[0,1,2,3,4,5],[1,4]] }
];
const esc = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const noteLinks = { lens:"lensing", convection:"convection", "electro-optic":"optics", quantum:"quantum" };

function detail(project) {
  const assets = (files[project.id] || []).map(asset => {
    const kind = path.extname(asset.file).slice(1).toUpperCase();
    return `<a class="file-link" href="${esc(asset.file)}"${kind === "ZIP" ? " download" : ""}><span class="file-type">${kind}</span><span>${esc(asset.label)}</span><span aria-hidden="true">${kind === "ZIP" ? "↓" : "↗"}</span></a>`;
  }).join("");
  const note = noteLinks[project.id];
  const tags = project.tags.map(tag => `<span>${esc(tag)}</span>`).join("");
  return `<template id="detail-${project.id}"><h2 id="viewer-title">${esc(project.title)}</h2><p class="summary">${esc(project.summary)}</p><div class="files">${assets}</div><div class="tags">${tags}</div><div class="detail-links"><a href="projects/${project.id}/">查看项目框架 <span aria-hidden="true">↗</span></a>${note ? `<a href="notes/#${note}">手记 ↗</a>` : ""}</div></template>`;
}

const groups = categories.map((category, index) => {
  const group = projects.filter(p => p.category === category);
  const {stars, lines} = charts[index];
  if (group.length !== stars.length) throw Error("Update star positions for " + category);
  const paths = lines.map(line => `<polyline points="${line.map(i => stars[i].join(",")).join(" ")}"/>`).join("");
  const anchors = group.map((p, i) => {
    const keywords = [p.title, names[p.id], p.summary, p.category, ...p.tags, ...p.materials].join(" ");
    return `<a class="star${i === 0 ? " primary" : ""}" style="--x:${stars[i][0]}%;--y:${stars[i][1]}%" data-id="${p.id}" data-words="${esc(keywords)}" href="projects/${p.id}/" aria-label="${esc(p.title)}"><i class="light" aria-hidden="true"></i><span class="star-name">${esc(names[p.id])}</span></a>`;
  }).join("\n");
  return `<section class="constellation c${index}" data-category="${esc(category)}" aria-labelledby="cat-${index}"><h2 id="cat-${index}"><span class="category-dot" aria-hidden="true"></span>${esc(category)}</h2><div class="chart"><svg class="connections" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>${anchors}</div>${group.map(detail).join("\n")}</section>`;
});

const indexFile = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(indexFile, "utf8");
const marker = /<!-- catalogue:start -->[\s\S]*?<!-- catalogue:end -->/;
if (!marker.test(html)) throw Error("Missing catalogue markers");
fs.writeFileSync(indexFile, html.replace(marker, () => "<!-- catalogue:start -->\n" + groups.join("\n") + "\n<!-- catalogue:end -->"));
