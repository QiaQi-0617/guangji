"use strict";

const allCategory = "全部";
const filters = document.querySelector("#filters");
const grid = document.querySelector("#projects");
const count = document.querySelector("#count");
const search = document.querySelector("#search");
const detail = document.querySelector("#detail");
let category = allCategory;
let previousHash = "";
let previousFocus;

function createElement(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function renderProjects() {
  const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = projects.filter((project) => {
    const searchable = [
      project.title, project.category, project.status, project.summary,
      ...project.tags, ...project.materials
    ].join(" ").toLowerCase();
    return (category === allCategory || project.category === category)
      && query.every((word) => searchable.includes(word));
  });

  grid.replaceChildren(...matches.map((project) => {
    const card = createElement("article", "", "card");
    const meta = createElement("p", "", "card-meta");
    meta.append(createElement("span", project.category), createElement("span", project.status));
    const title = createElement("h3", "");
    const link = createElement("a", project.title);
    link.href = "#project-" + project.id;
    title.append(link);
    const tags = createElement("ul", "", "tags");
    tags.append(...project.tags.map((tag) => createElement("li", tag)));
    card.append(meta, title, createElement("p", project.summary), tags);
    return card;
  }));

  count.textContent = matches.length + " 件作品";
  document.querySelector("#empty").hidden = matches.length > 0;
  for (const button of filters.children) {
    button.setAttribute("aria-pressed", button.textContent === category);
  }
}

function openProjectFromURL() {
  const project = projects.find((item) => location.hash === "#project-" + item.id);
  if (!project) {
    if (detail.open) detail.close();
    return;
  }

  document.querySelector("#detail-meta").textContent = project.category + " · " + project.status;
  document.querySelector("#detail-title").textContent = project.title;
  document.querySelector("#detail-summary").textContent = project.summary;
  document.querySelector("#detail-materials").replaceChildren(
    ...project.materials.map((item) => createElement("li", item))
  );
  document.querySelector("#detail-reuse").textContent = project.reuse;
  if (!detail.open) {
    detail.showModal();
    detail.scrollTop = 0;
  }
}

for (const option of [allCategory, ...categories]) {
  const button = createElement("button", option);
  button.type = "button";
  button.addEventListener("click", () => {
    category = option;
    renderProjects();
  });
  filters.append(button);
}

search.addEventListener("input", renderProjects);
document.querySelector("#clear").addEventListener("click", () => {
  category = allCategory;
  search.value = "";
  renderProjects();
  search.focus();
});

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#project-"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  previousHash = location.hash;
  previousFocus = link;
  history.pushState(null, "", link.hash);
  openProjectFromURL();
});
window.addEventListener("hashchange", openProjectFromURL);
document.querySelector("#close-detail").addEventListener("click", () => detail.close());
detail.addEventListener("click", (event) => {
  if (event.target === detail) detail.close();
});
detail.addEventListener("close", () => {
  if (location.hash.startsWith("#project-")) {
    history.replaceState(null, "", previousHash || location.pathname + location.search);
  }
  previousFocus?.focus({ preventScroll: true });
  previousHash = "";
  previousFocus = undefined;
});

renderProjects();
openProjectFromURL();
