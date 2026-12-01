"use strict";

const root = document.documentElement;
const $ = selector => document.querySelector(selector);
const groups = [...document.querySelectorAll(".constellation")];
const stars = [...document.querySelectorAll(".star")];
const viewer = $("#viewer");
const content = $("#viewer-content");
const media = window.matchMedia("(prefers-reduced-motion: reduce)");
let selected = null;
let opener = null;
const orb = $("#focused-orb");
let flight = null;
let closing = false;
let detailTransitions = [];
let paused = false;
try { paused = localStorage.getItem("atlas-paused") === "yes"; } catch { /* Storage is optional. */ }

function updateMotion() {
  root.classList.toggle("paused", paused || media.matches);
  $("#motion").setAttribute("aria-pressed", String(paused || media.matches));
  $("#motion").setAttribute("aria-label", paused ? "播放星空动态" : "暂停星空动态");
  $("#motion").hidden = media.matches;
  if (paused || media.matches) {
    flight?.finish();
    detailTransitions.forEach(animation => animation.finish());
  }
}
function canAnimate() { return !paused && !media.matches && typeof Element.prototype.animate === "function"; }
$("#motion").addEventListener("click", () => {
  paused = !paused;
  try { localStorage.setItem("atlas-paused", paused ? "yes" : "no"); } catch { /* Keep the preference for this visit. */ }
  updateMotion();
});
media.addEventListener("change", updateMotion);
updateMotion();

const glints = document.createDocumentFragment();
for (let i = 0; i < 48; i++) {
  const point = document.createElement("i");
  point.style.cssText = `--x:${(i * 61.803 + 4.4) % 100}%;--y:${(i * i * 3.737 + 2.8) % 100}%;--size:${i % 7 === 0 ? 2 : 1}px;--delay:-${i % 13}s;--speed:${3 + i % 6}s`;
  glints.append(point);
}
$(".twinkles").append(glints);

function setView(list) {
  root.classList.toggle("list", list);
  $("#map-mode").setAttribute("aria-pressed", String(!list));
  $("#list-mode").setAttribute("aria-pressed", String(list));
}
$("#map-mode").addEventListener("click", () => setView(false));
$("#list-mode").addEventListener("click", () => setView(true));

const field = $("#search");
let activeCategory = "";
const keys = [...document.querySelectorAll(".legend-key")];
const panel = $("#search-panel");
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
      star.hidden = !matches || (activeCategory !== "" && group.dataset.category !== activeCategory);
      if (!star.hidden) count++;
    }
    group.hidden = count === 0;
    total += count;
  }
  $("#results").textContent = total + " 件作品";
  $("#empty").hidden = total !== 0;
}
function setPanel(open) {
  panel.hidden = !open;
  $("#search-toggle").setAttribute("aria-expanded", String(open));
  if (open) field.focus(); else $("#search-toggle").focus();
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
panel.addEventListener("keydown", event => { if (event.key === "Escape") setPanel(false); });
field.addEventListener("input", filter);
window.addEventListener("pageshow", filter);

const map = $(".atlas-map");
const galaxy = $(".galaxy");
function alignWithPhotograph() {
  if (innerWidth <= 760 || root.classList.contains("list")) return;
  const frame = map.getBoundingClientRect();
  const skyFrame = $(".sky").getBoundingClientRect();
  const scale = Math.max(galaxy.offsetWidth / 1672, galaxy.offsetHeight / 941);
  const width = 1672 * scale, height = 941 * scale;
  const left = skyFrame.left + galaxy.offsetLeft + (galaxy.offsetWidth - width) * .5 - frame.left;
  const top = skyFrame.top + galaxy.offsetTop + (galaxy.offsetHeight - height) * .4 - frame.top;
  for (const star of stars.filter(item => item.dataset.photo)) {
    const [u,v] = star.dataset.photo.split(",").map(Number);
    const x = left + width * u / 100, y = top + height * v / 100;
    const inside = x > 32 && x < frame.width - 32 && y > 20 && y < frame.height - 25;
    if (inside) {
      star.style.setProperty("--aligned-x", x + "px");
      star.style.setProperty("--aligned-y", y + "px");
    } else {
      star.style.removeProperty("--aligned-x");
      star.style.removeProperty("--aligned-y");
    }
  }
}
const resize = new ResizeObserver(() => { if (!viewer.open) alignWithPhotograph(); });
resize.observe(map);
alignWithPhotograph();

function peers(star) {
  return [...star.closest(".constellation").querySelectorAll(".star")].filter(anchor => !anchor.hidden);
}
function render(star) {
  selected = star;
  const group = star.closest(".constellation");
  const members = peers(star);
  $("#viewer-category").textContent = group.dataset.category;
  $("#viewer-title").textContent = star.getAttribute("aria-label");
  viewer.style.setProperty("--star", getComputedStyle(group).getPropertyValue("--star"));
  const art = star.querySelector(".star-image").cloneNode();
  art.removeAttribute("class");
  orb.replaceChildren(art);
  content.replaceChildren(document.getElementById("detail-" + star.dataset.id).content.cloneNode(true));
  $("#position").textContent = (members.indexOf(star) + 1) + " / " + members.length;
  $("#prev").disabled = $("#next").disabled = members.length < 2;
  $(".viewer-shell").scrollTop = 0;
}
function originTransform(from) {
  const to = $(".focus-stage").getBoundingClientRect();
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  return `translate3d(${x}px,${y}px,0) scale(${from.width / to.width})`;
}
function revealDetails(delay) {
  detailTransitions.forEach(animation => animation.cancel());
  detailTransitions = [];
  if (!canAnimate()) return;
  detailTransitions = [$(".focus-heading"),$(".viewer-shell")].map(node => node.animate(
    [{opacity:0},{opacity:1}], {duration:230,delay,fill:"backwards",easing:"ease-out"}));
}
function approach(star, first) {
  flight?.cancel();
  const start = star.querySelector(".star-image").getBoundingClientRect();
  const fraction = (pos, total) => Math.max(-1,Math.min(1,(pos / total - .5) * 2));
  root.style.setProperty("--camera-x", -1.5 * fraction(start.left + start.width/2,innerWidth) + "%");
  root.style.setProperty("--camera-y", -1.5 * fraction(start.top + start.height/2,innerHeight) + "%");
  render(star);
  if (first) viewer.showModal();
  if (canAnimate()) {
    flight = orb.animate([{transform:originTransform(start)}, {transform:"none"}],
      {duration:first ? 720 : 470,easing:"cubic-bezier(.32,.05,.17,1)"});
  }
  revealDetails(first ? 320 : 150);
}
function advance(direction) {
  if (closing) return;
  const members = peers(selected);
  if (members.length < 2) return;
  const index = (members.indexOf(selected) + direction + members.length) % members.length;
  approach(members[index],false);
}
$("#prev").addEventListener("click", () => advance(-1));
$("#next").addEventListener("click", () => advance(1));

for (const star of stars) star.addEventListener("click", event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof viewer.showModal !== "function") return;
  event.preventDefault();
  opener = star;
  approach(star,true);
});
async function leave() {
  if (closing || !viewer.open) return;
  closing = true;
  const present = getComputedStyle(orb).transform;
  flight?.cancel();
  if (canAnimate()) {
    const back = selected.querySelector(".star-image").getBoundingClientRect();
    flight = orb.animate([{transform:present},{transform:originTransform(back),opacity:.3}],
      {duration:310,easing:"ease-in",fill:"forwards"});
    try { await flight.finished; } catch { /* Closing still restores the map. */ }
  }
  viewer.close();
}
viewer.querySelector(".close").addEventListener("click", leave);
viewer.addEventListener("cancel", event => { event.preventDefault(); leave(); });
viewer.addEventListener("click", event => { if (event.target === $(".observatory")) leave(); });
viewer.addEventListener("close", () => {
  closing = false;
  flight?.cancel();
  detailTransitions.forEach(animation => animation.cancel());
  opener?.focus({preventScroll:true});
});
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    advance(event.key === "ArrowLeft" ? -1 : 1);
  }
});
function legacyLink() {
  const star = stars.find(item => location.hash === "#project-" + item.dataset.id);
  if (star) location.replace(star.href);
}
window.addEventListener("hashchange", legacyLink);
legacyLink();
root.classList.add("js");
