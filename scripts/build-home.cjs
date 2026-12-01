const fs = require("node:fs");
const path = require("node:path");
const { categories, projects } = require("../projects.js");
const files = require("../works/catalogue.json");

const names = {
  lens: "引力透镜", convection: "热对流", "electro-optic": "电光效应", beta: "β 粒子", tem: "电镜标定", "optical-pumping": "光泵浦",
  siln: "Si–LN 光子计算", "diamond-gan": "金刚石–GaN", tfln: "薄膜铌酸锂",
  papers: "Aurora Papers", qingli: "青历", attention: "执行支持", "home-menu": "家庭点菜", "latex-preview": "LaTeX 预览", vscode: "VS Code",
  "class-notes":"课堂笔记", "pku-report": "实验报告模板", quantum: "量子力学", lithography: "光刻机", slides: "Slide Maker", functions: "函数与方程", "literature-search": "文献检索"
};
// Positions in a single sky, spectral profile, and width of the diffraction glow.
const lights = {
  lens: [25,30,29,20,"pearl",112], convection: [49,10,21,6,"amber",55],
  "electro-optic":[77,69,78,80,"blue",49], beta:[34,78,46,75,"double",46],
  tem:[92,48,86,29,"pearl",45], "optical-pumping":[6,26,13,34,"violet",56],
  siln:[62,48,68,57,"gold",104], "diamond-gan":[42,58,31,61,"pearl",59], tfln:[52,86,65,93,"blue",68],
  papers:[13,77,23,82,"violet",73], qingli:[65,11,48,12,"pearl",45], attention:[31,54,23,46,"double",57],
  "home-menu":[74,35,81,42,"amber",50], "latex-preview":[93,81,16,94,"blue",49], vscode:[21,91,12,70,"pearl",44],
  "pku-report":[13,47,50,35,"violet",66], quantum:[84,17,78,8.5,"blue",82], lithography:[55,28,61,23,"pearl",42],
  slides:[70,94,91,65,"gold",50], functions:[87,61,57,69,"violet",48], "literature-search":[37,16,45,88,"amber",49],
  "class-notes":[43,35,48,49,"double",84]
};
// Bright features measured in the background plate, from its top left.
const photoPoints = { lens:[23.92,28.16], "pku-report":[12.38,50.05], papers:[24.10,75.88], tem:[92.52,62.70] };
const landmarks = new Set(["lens","siln","class-notes"]);
const esc = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const noteLinks = { lens:"lensing", convection:"convection", "electro-optic":"optics", quantum:"quantum" };

const preview = require("./work-preview.cjs");

function detail(project) {
  const media = preview(project, files[project.id]);
  const assets = (files[project.id] || []).map(asset => {
    const kind = path.extname(asset.file).slice(1).toUpperCase();
    return `<a class="file-link" href="${esc(asset.file)}"${kind === "ZIP" ? " download" : ""}><span class="file-type">${kind}</span><span>${esc(asset.label)}</span><span aria-hidden="true">${kind === "ZIP" ? "↓" : "↗"}</span></a>`;
  }).join("");
  const note = noteLinks[project.id];
  return `<template id="detail-${project.id}"><p class="summary">${esc(project.summary)}</p>${media}<div class="files">${assets}</div><div class="detail-links"><a href="projects/${project.id}/">查看项目框架 <span aria-hidden="true">↗</span></a>${note ? `<a href="notes/#${note}">手记 ↗</a>` : ""}</div></template>`;
}

const groups = categories.map((category, index) => {
  const group = projects.filter(p => p.category === category);
  const anchors = group.map(p => {
    const [x, y, mobileX, mobileY, texture, diameter] = lights[p.id];
    const source = photoPoints[p.id];
    const distance = diameter >= 80 ? "near" : diameter >= 53 ? "mid" : "far";
    const keywords = [p.title, names[p.id] || p.title, p.summary, p.category, ...p.tags, ...p.materials].join(" ");
    return `<a class="star ${distance}${landmarks.has(p.id) ? " landmark" : ""}"${source ? ` data-photo="${source.join(",")}"` : ""} style="--x:${x}%;--y:${y}%;--mobile-x:${mobileX}%;--mobile-y:${mobileY}%;--diameter:${diameter}px" data-id="${p.id}" data-words="${esc(keywords)}" href="projects/${p.id}/" aria-label="${esc(p.title)}"><img class="star-image" src="assets/starlight/${texture}.webp" alt="" width="640" height="640" draggable="false"><span class="star-name">${esc(names[p.id] || p.title)}</span></a>`;
  }).join("\n");
  return `<section class="constellation c${index}" data-category="${esc(category)}" aria-labelledby="cat-${index}"><h2 id="cat-${index}"><span class="category-dot" aria-hidden="true"></span>${esc(category)}</h2><div class="chart">${anchors}</div>${group.map(detail).join("\n")}</section>`;
});

const indexFile = path.join(__dirname, "..", "index.html");
const legend = ["全部",...categories].map((label, i) =>
  `<button type="button" class="legend-key${i ? " c" + (i-1) : ""}" data-filter="${i ? esc(label) : ""}" aria-pressed="${!i}">${i ? '<i aria-hidden="true"></i>' : ""}${esc(label)}</button>`).join("");
const html = fs.readFileSync(indexFile, "utf8")
  .replace(/<!-- legend:start -->[\s\S]*?<!-- legend:end -->/, "<!-- legend:start -->" + legend + "<!-- legend:end -->")
  .replace(/(<span id="results" role="status">)\d+ 件作品/, (_,start) => start + projects.length + " 件作品");
const marker = /<!-- catalogue:start -->[\s\S]*?<!-- catalogue:end -->/;
if (!marker.test(html)) throw Error("Missing catalogue markers");
fs.writeFileSync(indexFile, html.replace(marker, () => "<!-- catalogue:start -->\n" + groups.join("\n") + "\n<!-- catalogue:end -->"));
