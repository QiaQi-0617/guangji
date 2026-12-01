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
let flight = null;
let transition = null;
let paused = false;
try { paused = localStorage.getItem("atlas-paused") === "yes"; } catch { /* Storage is optional. */ }

function updateMotion() {
  root.classList.toggle("paused", paused || media.matches);
  $("#motion").setAttribute("aria-pressed", String(paused || media.matches));
  $("#motion").setAttribute("aria-label", paused ? "播放星空动态" : "暂停星空动态");
  $("#motion").hidden = media.matches;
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
const category = $("#category");
const panel = $("#search-panel");
for (const group of groups) category.add(new Option(group.dataset.category, group.dataset.category));
function filter() {
  const terms = field.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  root.classList.toggle("filtered", terms.length > 0);
  let total = 0;
  for (const group of groups) {
    let count = 0;
    for (const star of group.querySelectorAll(".star")) {
      const matches = terms.every(term => star.dataset.words.toLowerCase().includes(term));
      star.hidden = !matches || (category.value !== "" && group.dataset.category !== category.value);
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
  category.value = "";
  filter();
  setPanel(false);
}
$("#search-toggle").addEventListener("click", () => setPanel(panel.hidden));
$("#clear-search").addEventListener("click", clearSearch);
$("#reset").addEventListener("click", clearSearch);
panel.addEventListener("submit", event => { event.preventDefault(); setPanel(false); });
panel.addEventListener("keydown", event => { if (event.key === "Escape") setPanel(false); });
field.addEventListener("input", filter);
category.addEventListener("change", filter);
window.addEventListener("pageshow", filter);

function peers(star) {
  return [...star.closest(".constellation").querySelectorAll(".star")].filter(anchor => !anchor.hidden);
}
function render(star, direction = 0) {
  selected = star;
  const group = star.closest(".constellation");
  const members = peers(star);
  $("#viewer-category").textContent = group.dataset.category;
  viewer.style.setProperty("--star", getComputedStyle(group).getPropertyValue("--star"));
  content.replaceChildren(document.getElementById("detail-" + star.dataset.id).content.cloneNode(true));
  $("#position").textContent = (members.indexOf(star) + 1) + " / " + members.length;
  $("#prev").disabled = $("#next").disabled = members.length < 2;
  if (direction && canAnimate()) {
    transition?.cancel();
    transition = content.animate([
      { opacity: .15, transform: `translateX(${direction * 12}px)` }, { opacity: 1, transform: "none" }
    ], { duration: 245, easing: "ease-out" });
  }
}
function advance(direction) {
  const members = peers(selected);
  const next = (members.indexOf(selected) + direction + members.length) % members.length;
  render(members[next], direction);
}
$("#prev").addEventListener("click", () => advance(-1));
$("#next").addEventListener("click", () => advance(1));

async function openStar(anchor) {
  const ticket = {};
  if (flight) flight.animation?.cancel();
  flight = ticket;
  opener = anchor;
  if (canAnimate()) {
    const box = anchor.querySelector(".light").getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const light = document.createElement("span");
    light.className = "flying-star";
    light.setAttribute("aria-hidden","true");
    light.style.left = x + "px";
    light.style.top = y + "px";
    light.style.setProperty("--star", getComputedStyle(anchor).getPropertyValue("--star"));
    document.body.append(light);
    const dx = window.innerWidth / 2 - x, dy = window.innerHeight / 2 - y;
    ticket.animation = light.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(4)`, opacity: .9, offset: .8 },
      { transform: `translate(${dx}px,${dy}px) scale(9)`, opacity: 0 }
    ], { duration: 470, easing: "cubic-bezier(.35,.08,.25,1)", fill: "forwards" });
    try { await ticket.animation.finished; } catch { /* A newer selection replaced this flight. */ }
    light.remove();
  }
  if (flight !== ticket) return;
  flight = null;
  render(anchor);
  viewer.showModal();
  if (canAnimate()) viewer.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "scale(1)" }], {duration: 230, easing: "ease-out"});
}
for (const star of stars) star.addEventListener("click", event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof viewer.showModal !== "function") return;
  event.preventDefault();
  openStar(star);
});
viewer.querySelector(".close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener("close", () => { transition?.cancel(); opener?.focus({ preventScroll:true }); });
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
