const fs = require("node:fs");
const path = require("node:path");
const { categories, projects } = require("../projects.js");

const indexFile = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(indexFile, "utf8");
const escape = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const groups = categories.map((category) => {
  const entries = projects.filter((project) => project.category === category).map((project) => {
    const words = [project.title, project.category, project.summary, project.status, ...project.tags, ...project.materials].join(" ");
    const label = project.id === "qingli" ? "青历 · 课表日历" : project.title;
    return `            <li data-search="${escape(words)}"><a href="projects/${project.id}/">${escape(label)}</a></li>`;
  });
  return `        <section class="subject" data-category="${escape(category)}">
          <h3>${escape(category)}</h3>
          <ul>
${entries.join("\n")}
          </ul>
        </section>`;
});
const catalogue = /<!-- catalogue:start -->[\s\S]*?<!-- catalogue:end -->/;
if (!catalogue.test(html)) throw new Error("Missing catalogue markers in index.html");
fs.writeFileSync(indexFile, html.replace(catalogue, () =>
  "<!-- catalogue:start -->\n" + groups.join("\n") + "\n        <!-- catalogue:end -->"));
