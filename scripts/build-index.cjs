const fs = require("node:fs");
const path = require("node:path");
const {categories, projects} = require("../projects.js");

const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const contents = categories.map((category, index) => {
  const label = ["物理与仿真", "研究", "工具", "讲义与手记"][index];
  const entries = projects.filter(project => project.category === category)
    .map(({id, title}) => `<li><a href="projects/${id}/" data-work="${id}">${escape(title)}</a></li>`);
  return `      <section><h3>${label}</h3><ul>\n        ${entries.join("\n        ")}\n      </ul></section>`;
}).join("\n");

const file = path.resolve(__dirname, "../reading.html");
const html = fs.readFileSync(file, "utf8");
const marker = /<!-- contents:start -->[\s\S]*?<!-- contents:end -->/;
if (!marker.test(html)) throw new Error("Missing contents markers");
fs.writeFileSync(file, html.replace(marker, `<!-- contents:start -->\n${contents}\n      <!-- contents:end -->`));
