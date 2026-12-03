const readingLink = require("./reading-link.cjs");
const images = {
  convection: ["notes/convection.webp","实验照片与径向剖面"],
  "class-notes": ["works/class-notes/core/relativity.webp","广义相对论手写选页"],
  "diamond-gan": ["works/diamond-gan/model.webp","剪滞模型的扫描结果"]
};
const plates = {
  beta:"模拟能谱报告原页", "electro-optic":"电光效应实验报告原页",
  "optical-pumping":"光泵浦实验报告原页", tem:"电镜标定报告原页", quantum:"量子讲义原页",
  papers:"Aurora Papers 应用原图标", qingli:"青历的应用原图标", "home-menu":"家庭点菜应用封面",
  siln:"六维标称传输矩阵的极点样例", tfln:"零相位耦合矩阵与超模基底的对照",
  "pku-report":"可编辑报告模板的编译原页"
};
for (const [id,caption] of Object.entries(plates)) images[id] = ["assets/previews/" + id + ".webp",caption];

// Short specimens drawn from the public project files.
const specimens = {
  attention:["code","intent.js","规划意图",["WRITE_CUE","READ_CUE","DISCUSS_CUE"]],
  "latex-preview":["code","latex_live_mcp.py","编译与监听",["latex_build_once","latex_watch_start","latex_watch_status","latex_watch_stop"]],
  vscode:["code","latex.json","LaTeX 输入片段",["ctexart   →   Chinese article","fig       →   Figure","tab       →   Table"]],
  functions:["paper","教师版 · 课堂微例","高次多项式因式分解",["x⁴ + x³ − 7x² − x + 6","= (x − 1)(x + 1)(x − 2)(x + 3)"]],
  lithography:["paper","课程汇报 · 技术路线","光刻的分辨率",["DUV　／　浸没式","EUV　／　High-NA"]],
  slides:["paper","演示文稿 · 修订记录","最后一轮复核",["第 2 页　　　目录跳转","第 36 页　　 结语","第 37–38 页　参考文献"]],
  "literature-search":["paper","教学视频 · 旁白","从问题开始检索",["00:23　先说清楚你要查什么","00:56　去哪里搜","01:34　关键词怎么组合"]]
};
module.exports = function preview(project, files, prefix = "") {
  if (project.id === "lens") {
    return `<a class="work-preview lens-art" href="${prefix}${files[0].file}" aria-label="爱因斯坦环示意，进入引力透镜模拟器"><img src="${prefix}assets/einstein-ring.webp" alt="" width="1672" height="941"></a>`;
  }
  const image = images[project.id];
  const destination = project.id === "diamond-gan" ? image[0] : files[0].file;
  if (image) {
    return `<a class="work-preview" href="${prefix}${readingLink(destination)}" aria-label="打开作品，${image[1]}"><img src="${prefix}${image[0]}" alt="${image[1]}" loading="lazy"></a>`;
  }
  const [style,caption,heading,lines] = specimens[project.id];
  return `<a class="work-preview specimen ${style}" href="${prefix}${readingLink(destination)}"><small>${caption}</small><strong>${heading}</strong><span class="sample-lines">${lines.map(line=>`<span>${line}</span>`).join("")}</span></a>`;
};
