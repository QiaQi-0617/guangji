"use strict";

const root = document.documentElement;
const $ = selector => document.querySelector(selector);
const groups = [...document.querySelectorAll(".constellation")];
const stars = [...document.querySelectorAll(".star")];
const map = $(".atlas-map");
const viewer = $("#viewer");
const featured = $("#featured");
const projectList = $(".featured-list");
const defaultItems = [...projectList.children];
const viewerTitle = $("#viewer-title");
const content = $("#viewer-content");
const orb = $("#focused-orb");
const dust = $(".twinkles");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const smallScreen = matchMedia("(max-width: 850px)");
let selected;
let opener;
let flight;
let reveal;

const glints = document.createDocumentFragment();
for (let i = 0; i < 40; i++) {
  const point = document.createElement("i");
  point.style.cssText = `--x:${(i * 61.803 + 4.4) % 100}%;--y:${(i * i * 3.737 + 2.8) % 100}%;--size:${i % 7 === 0 ? 2 : 1}px;--delay:-${i % 13}s;--speed:${3 + i % 6}s`;
  glints.append(point);
}
dust.append(glints);

function updateMotion() {
  root.classList.toggle("motion-enabled", !reducedMotion.matches);
  if (reducedMotion.matches) {
    flight?.cancel();
    reveal?.cancel();
  }
}
reducedMotion.addEventListener("change", updateMotion);
updateMotion();

map.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || reducedMotion.matches) return;
  const frame = map.getBoundingClientRect();
  dust.style.setProperty("--dust-x", ((event.clientX - frame.left) / frame.width - .5) * 22 + "px");
  dust.style.setProperty("--dust-y", ((event.clientY - frame.top) / frame.height - .5) * 16 + "px");
}, {passive:true});
map.addEventListener("pointerleave", () => {
  dust.style.removeProperty("--dust-x");
  dust.style.removeProperty("--dust-y");
});

function setView(list) {
  root.classList.toggle("list", list);
  $("#map-mode").setAttribute("aria-pressed", String(!list));
  $("#list-mode").setAttribute("aria-pressed", String(list));
  $("#map-title").textContent = list ? "目录" : "星图";
}
$("#map-mode").addEventListener("click", () => setView(false));
$("#list-mode").addEventListener("click", () => setView(true));

const field = $("#search");
const keys = [...document.querySelectorAll(".legend-key")];
const panel = $("#search-panel");
let activeCategory = "";
for (const key of keys) key.addEventListener("click", () => {
  activeCategory = key.dataset.filter;
  filter();
});

function filter() {
  const terms = field.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  root.classList.toggle("show-names", !!activeCategory || terms.length > 0);
  for (const key of keys) key.setAttribute("aria-pressed", String(key.dataset.filter === activeCategory));
  let total = 0;
  for (const group of groups) {
    let count = 0;
    for (const star of group.querySelectorAll(".star")) {
      const matches = terms.every(term => star.dataset.words.toLowerCase().includes(term));
      star.hidden = !matches || (!!activeCategory && group.dataset.category !== activeCategory);
      if (!star.hidden) count++;
    }
    group.hidden = count === 0;
    total += count;
  }
  $("#results").textContent = total + " 件作品";
  $("#empty").hidden = total !== 0;
  updateProjectList(!!activeCategory || terms.length > 0);
  if (selected?.hidden) clearSelection();
  else if (selected) updatePosition();
}

function updateProjectList(filtered) {
  $("#featured-title").textContent = filtered ? activeCategory || "搜索结果" : "精选作品";
  if (!filtered) {
    projectList.replaceChildren(...defaultItems);
    return;
  }
  const items = stars.filter(star => !star.hidden).map(star => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = star.href;
    link.dataset.open = star.dataset.id;
    const image = star.querySelector("img").cloneNode();
    image.removeAttribute("class");
    const title = document.createElement("span");
    title.textContent = star.querySelector(".star-name").textContent;
    link.append(image, title);
    item.append(link);
    return item;
  });
  projectList.replaceChildren(...items);
}

function setPanel(open) {
  panel.hidden = !open;
  $("#search-toggle").setAttribute("aria-expanded", String(open));
  (open ? field : $("#search-toggle")).focus();
}
function clearSearch() {
  field.value = "";
  activeCategory = "";
  filter();
  setPanel(false);
}
$("#search-toggle").addEventListener("click", () => setPanel(panel.hidden));
$("#clear-search").addEventListener("click", clearSearch);
$("#reset").addEventListener("click", clearSearch);
panel.addEventListener("submit", event => { event.preventDefault(); setPanel(false); });
panel.addEventListener("keydown", event => {
  if (event.key === "Escape") { event.stopPropagation(); setPanel(false); }
});
field.addEventListener("input", filter);
window.addEventListener("pageshow", filter);

function peers(star) {
  return [...star.closest(".constellation").querySelectorAll(".star")].filter(link => !link.hidden);
}

function updatePosition() {
  const members = peers(selected);
  $("#position").textContent = (members.indexOf(selected) + 1) + " / " + members.length;
  $("#prev").disabled = $("#next").disabled = members.length < 2;
}

function flightTransform(from) {
  const to = $(".focus-stage").getBoundingClientRect();
  const x = from.left + (from.width - to.width) / 2 - to.left;
  const y = from.top + (from.height - to.height) / 2 - to.top;
  return `translate3d(${x}px,${y}px,0) scale(${from.width / to.width})`;
}

function showProject(star, activation) {
  flight?.cancel();
  reveal?.cancel();
  selected?.removeAttribute("data-active");
  selected = star;
  star.setAttribute("data-active", "");
  const starArt = star.querySelector(".star-image");
  const start = starArt.getBoundingClientRect();
  const group = star.closest(".constellation");
  $("#viewer-category").textContent = group.dataset.category;
  viewerTitle.textContent = star.querySelector(".star-name").textContent;
  content.replaceChildren(document.getElementById("detail-" + star.dataset.id).content.cloneNode(true));
  const art = starArt.cloneNode();
  art.removeAttribute("class");
  orb.replaceChildren(art);
  map.classList.add("has-selection");
  featured.hidden = true;
  viewer.hidden = false;
  updatePosition();
  if (!reducedMotion.matches && typeof orb.animate === "function") {
    if (!root.classList.contains("list")) {
      flight = orb.animate([{transform:flightTransform(start), opacity:.65},{transform:"none", opacity:1}],
        {duration:630,easing:"cubic-bezier(.25,.13,.17,1)"});
    }
    reveal = viewer.animate([{opacity:.4,transform:"translateY(5px)"},{opacity:1,transform:"none"}], {duration:300});
  }
  if (activation?.detail === 0) viewerTitle.focus({preventScroll:!smallScreen.matches});
  else if (activation && smallScreen.matches) {
    viewer.scrollIntoView({behavior:reducedMotion.matches ? "instant" : "smooth",block:"nearest"});
  }
}

function clearSelection(restoreFocus = false) {
  flight?.cancel();
  reveal?.cancel();
  selected?.removeAttribute("data-active");
  selected = null;
  map.classList.remove("has-selection");
  viewer.hidden = true;
  featured.hidden = false;
  if (restoreFocus) opener?.focus();
}

function advance(direction) {
  if (!selected) return;
  const members = peers(selected);
  if (members.length < 2) return;
  showProject(members[(members.indexOf(selected) + direction + members.length) % members.length]);
}
$("#prev").addEventListener("click", () => advance(-1));
$("#next").addEventListener("click", () => advance(1));
$(".close").addEventListener("click", () => clearSelection(true));

function activate(event, link) {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const star = link.dataset.open ? stars.find(item => item.dataset.id === link.dataset.open) : link;
  if (!star || star.hidden) return;
  event.preventDefault();
  opener = link;
  showProject(star, event);
}
for (const star of stars) star.addEventListener("click", event => activate(event, star));
featured.addEventListener("click", event => {
  const link = event.target.closest("[data-open]");
  if (link) activate(event, link);
});
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    advance(event.key === "ArrowLeft" ? -1 : 1);
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && selected) clearSelection(true);
});
function legacyLink() {
  const star = stars.find(item => location.hash === "#project-" + item.dataset.id);
  if (star) location.replace(star.href);
}
window.addEventListener("hashchange", legacyLink);
legacyLink();
root.classList.add("js");
