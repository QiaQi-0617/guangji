"use strict";

const groups = [...document.querySelectorAll(".subject")];
const search = document.querySelector("#search");
const select = document.querySelector("#category");
const projects = [...document.querySelectorAll(".subject li")];

function followLegacyProjectLink() {
  if (!location.hash.startsWith("#project-")) return;
  const id = location.hash.slice("#project-".length);
  const link = projects.map(item => item.querySelector("a")).find(
    item => item.getAttribute("href") === "projects/" + id + "/"
  );
  if (link) location.replace(link.href);
}

function filterProjects() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const group of groups) {
    const inCategory = select.selectedIndex === 0 || select.value === group.dataset.category;
    let visible = 0;
    for (const item of group.querySelectorAll("li")) {
      const words = item.dataset.search.toLowerCase();
      item.hidden = !inCategory || !terms.every(term => words.includes(term));
      if (!item.hidden) visible++;
    }
    group.hidden = visible === 0;
    total += visible;
  }
  document.querySelector("#results").textContent = "共 " + total + " 个项目";
  document.querySelector("#empty").hidden = total > 0;
}

for (const group of groups) select.add(new Option(group.dataset.category, group.dataset.category));
document.querySelector("#tools").hidden = false;
search.addEventListener("input", filterProjects);
select.addEventListener("change", filterProjects);
document.querySelector("#reset").addEventListener("click", () => {
  search.value = "";
  select.selectedIndex = 0;
  filterProjects();
  search.focus();
});
window.addEventListener("pageshow", filterProjects);
window.addEventListener("hashchange", followLegacyProjectLink);
followLegacyProjectLink();
