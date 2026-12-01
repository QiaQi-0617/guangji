const previews = {
  lens:["assets/lens-verification.webp","引力透镜观测站的验证界面"],
  convection:["notes/convection.webp","实验照片与径向剖面"],
  "class-notes":["works/class-notes/mechanics.webp","理论力学的手写推导"],
  "diamond-gan":["works/diamond-gan/model.webp","剪滞模型的扫描结果"]
};
for (const id of ["beta","electro-optic","optical-pumping","tem","quantum"]) {
  previews[id] = ["assets/previews/" + id + ".webp", "作品原页预览"];
}

module.exports = function preview(project, files, prefix = "") {
  const visual = previews[project.id];
  if (!visual) return "";
  const destination = project.id === "diamond-gan" ? visual[0] : files[0].file;
  return `<a class="work-preview" href="${prefix}${destination}" aria-label="打开作品，${visual[1]}"><img src="${prefix}${visual[0]}" alt="${visual[1]}" loading="lazy"></a>`;
};
