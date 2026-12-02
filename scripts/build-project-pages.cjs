const readingLink = require("./reading-link.cjs");
// Run from any directory with: node scripts/build-project-pages.cjs
const lights = require("./star-lights.cjs");
const preview = require("./work-preview.cjs");
const fs = require("node:fs");
const path = require("node:path");
const { projects } = require("../projects.js");

const rootDirectory = path.resolve(__dirname, "..");
const outputDirectory = path.join(rootDirectory, "projects");
const catalogue = JSON.parse(fs.readFileSync(path.join(rootDirectory, "works/catalogue.json"), "utf8"));

// Case notes and figures have already been published in the public archive.
const cases = {
  lens: {
    heading: "用真实星系检查成像尺度",
    text: "在 SDSS J0946+1006 的案例中，模型根据恒星光谱速度弥散预测内环角半径为 1.384 ± 0.234 角秒。文献参考值为 1.430 ± 0.010 角秒。把这两个量和各自的不确定度放在一起，就能检验模拟的成像尺度。",
    anchor: "lensing",
    noteTitle: "用双环星系检查透镜的成像尺度",
    figure: {
      src: "../../assets/lens-verification.webp", width: 1150, height: 663,
      alt: "宇宙引力透镜观测站科研版的验证中心界面",
      caption: "科研版实机界面。验证中心将模型计算和核查过程放在同一个工作台中。"
    }
  },
  convection: {
    heading: "从照片中辨认第一圈卷纹",
    text: "逐档加热 2 mm 水层时，怎样确定卷纹开始清晰可辨？沿同一扇区取径向灰度剖面，再比较空间频谱。从 750 mA 到 800 mA，卷纹频带占分析频带总功率的份额从 34% 增至 87%。",
    anchor: "convection",
    noteTitle: "水层里，第一圈条纹什么时候出现？",
    figure: {
      src: "../../notes/convection.webp", width: 1040, height: 643,
      alt: "750、800、1000 毫安三档实验照片与各自的径向灰度曲线",
      caption: "实验报告原图。上排是三档加热电流下的斑图，下排是同一扇区的径向灰度剖面。"
    }
  },
  "electro-optic": {
    heading: "一组透射曲线的三种读数",
    text: "无云母片时，直接读取扫描峰谷得到的半波电压为 1393 V。对峰谷附近测点做局部二次拟合，结果为 1415.6 ± 3.6 V。倍频法独立测得 1422 V，可以据此比较不同定位方法的结果。",
    anchor: "optics",
    noteTitle: "平坦的峰顶，怎样读出半波电压？"
  },
  quantum: {
    heading: "换一个方向测量自旋",
    text: "先选出沿 z 轴自旋为 +ℏ/2 的粒子，再沿 x 轴测量，最后转回 z 轴。对第二次测量得到的任一分支，最后两个结果的概率都是 ½。这道思想实验用三次投影说明了测量顺序和状态更新。",
    anchor: "quantum",
    noteTitle: "同一个自旋，换一个方向再测会怎样？"
  }
};

const htmlEntities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

function renderCase(study) {
  if (!study) return "";
  const figure = study.figure;
  const image = figure ? `
      <figure class="project-figure">
        <a href="${figure.src}" aria-label="查看大图，${escapeHtml(figure.alt)}"><img src="${figure.src}" width="${figure.width}" height="${figure.height}" loading="lazy" alt="${escapeHtml(figure.alt)}"></a>
        <figcaption>${escapeHtml(figure.caption)}</figcaption>
      </figure>` : "";
  return `
    <section class="project-section project-case">
      <h2>${escapeHtml(study.heading)}</h2>
      <p>${escapeHtml(study.text)}</p>${image}
      <a class="project-note" href="../../notes/#${study.anchor}">学习手记 · ${escapeHtml(study.noteTitle)}</a>
    </section>`;
}

function renderAssets(project) {
  const files = catalogue[project.id];
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error("Missing public assets for " + project.id);
  }
  return files.map(({ file, label }) => {
    const components = file.split("/");
    if (components[0] !== "works" || components[1] !== project.id
      || components.some(part => !part || part === "." || part === ".." || part.includes("\\"))) {
      throw new Error("Invalid public file for " + project.id);
    }
    const size = fs.statSync(path.join(rootDirectory, file)).size;
    if (!size) throw new Error("Empty public file: " + file);
    const extension = path.extname(file).slice(1).toUpperCase();
    const readableSize = size < 1024 * 1024
      ? Math.max(1, Math.round(size / 1024)) + " KB"
      : (size / (1024 * 1024)).toFixed(1) + " MB";
    const href = readingLink(components.map(encodeURIComponent).join("/"));
    return `        <li><a href="../../${href}"${extension === "ZIP" ? " download" : ""}><strong>${escapeHtml(label)}</strong><small>${escapeHtml(extension)} · ${readableSize}</small></a></li>`;
  }).join("\n");
}

function renderPage(project) {
  const peers = projects.filter(p => p.category === project.category);
  const next = peers[(peers.indexOf(project)+1) % peers.length];
  const texture = lights[project.id][4];
  const primary = catalogue[project.id][0].file;
  const extension = path.extname(primary);
  const action = project.id === "lens" ? "进入模拟器" : project.id === "class-notes" ? "翻阅专业核心" :
    extension === ".zip" ? "下载作品包" : extension === ".pdf" ? "阅读原文" : "打开作品";
  const title = escapeHtml(project.title);
  const displayTitle = project.id === "lens" ? "<span>宇宙引力透镜</span> <span>观测站</span>" : title;
  const visual = project.id === "lens"
    ? `<a class="work-preview lens-art" href="../../${primary}" aria-label="爱因斯坦环示意，进入引力透镜模拟器"><img src="../../assets/einstein-ring.webp" alt="" width="1672" height="941"></a>`
    : preview(project, catalogue[project.id], "../../");
  const summary = escapeHtml(project.summary);
  const materials = project.materials.map(item => `<li>${escapeHtml(item)}</li>`).join("");
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${summary}">
  <meta name="theme-color" content="#0c1421">
  <title>${title} · 光迹</title>
  <link rel="stylesheet" href="../../style.css?v=gallery7">
  <link rel="stylesheet" href="../../assets/deep-sky.css?v=orbit">
  <link rel="stylesheet" href="../../assets/specimens.css?v=sky">
  <link rel="stylesheet" href="../project.css?v=orbit">
  <script src="../../assets/sky-dust.js?v=orbit" defer></script>
</head>
<body>
  <div class="deep-sky" aria-hidden="true"><canvas class="sky-particles"></canvas></div>
  <a class="skip" href="#project">跳到项目正文</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="../../" aria-label="光迹首页"><span class="orbit-mark" aria-hidden="true"></span><span>光迹</span></a>
      <nav class="section-nav" aria-label="主导航"><a href="../../#archive">项目星图</a><a href="../../notes/">学习手记</a></nav>
    </div>
  </header>
  <main id="project" class="project-sheet">
    <header class="project-heading">
      <div class="project-intro">
        <img class="project-light" src="../../assets/starlight/${texture}.webp" width="640" height="640" alt="">
        <p class="project-meta">${escapeHtml(project.category)}</p>
        <h1>${displayTitle}</h1>
        <a class="enter-work" href="../../${readingLink(primary)}"${extension === ".zip" ? " download" : ""}>${action}</a>
      </div>
      ${visual}
    </header>
    <div class="project-details">
      <details>
        <summary>作品文件</summary>
        <ul class="asset-list">
${renderAssets(project)}
        </ul>
      </details>
      <details>
        <summary>项目框架</summary>
        <p class="project-summary">${summary}</p>
        <ul class="framework">${materials}</ul>
        <p class="reuse">${escapeHtml(project.reuse)}</p>
${renderCase(cases[project.id])}
      </details>
    </div>
    <nav class="next-work" aria-label="同类作品"><a href="../../">返回星图</a><a href="../${next.id}/"><small>下一件</small>${escapeHtml(next.title)}</a></nav>
  </main>
</body>
</html>
`;
}

const outputs = projects.map(project => {
  if (!/^[a-z0-9-]+$/.test(project.id)) throw new Error("Invalid project ID: " + project.id);
  return { directory: path.join(outputDirectory, project.id), html: renderPage(project) };
});
for (const { directory, html } of outputs) {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "index.html"), html);
}
