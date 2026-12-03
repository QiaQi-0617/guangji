"use strict";

function followLegacyLink() {
  const match = /^#project-([a-z0-9-]+)$/.exec(location.hash);
  if (!match) return;
  const entry = [...document.querySelectorAll("[data-work]")].find(link => link.dataset.work === match[1]);
  if (entry) location.replace(entry.href);
}
followLegacyLink();
window.addEventListener("hashchange", followLegacyLink);

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const fold = document.querySelector(".reading-fold");
let turnInProgress = false;

async function playFold(update, backward) {
  const root = document.documentElement;
  root.dataset.pageTurn = backward ? "close" : "open";
  try {
    if (document.startViewTransition && CSS.supports("transform: skewX(atan2(1px, 1px))")) {
      const transition = document.startViewTransition(() => {
        update();
        fold.hidden = false;
      });
      await transition.finished;
    } else {
      const covered = {clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)"};
      const outside = side => ({clipPath: side === "right"
        ? "polygon(122% 0, 122% 0, 100% 100%, 100% 100%)"
        : "polygon(0 0, 0 0, -22% 100%, -22% 100%)"});
      fold.classList.add("fold-fallback");
      fold.hidden = false;
      const timing = {duration:310, easing:"cubic-bezier(.27,.62,.34,1)", fill:"both"};
      const enter = fold.animate([outside(backward ? "left" : "right"), covered], timing);
      await enter.finished;
      update();
      const leave = fold.animate([covered, outside(backward ? "right" : "left")], timing);
      enter.cancel();
      await leave.finished;
      leave.cancel();
    }
  } finally {
    fold.hidden = true;
    fold.classList.remove("fold-fallback");
    delete root.dataset.pageTurn;
  }
}

for (const link of document.querySelectorAll("a[data-turn]")) {
  link.addEventListener("click", async event => {
    if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target || motionPreference.matches || !fold.animate) return;
    event.preventDefault();
    if (turnInProgress) return;

    turnInProgress = true;
    let moved = false;
    const move = () => {
      if (moved) return;
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      target.scrollIntoView({behavior:"instant", block:"start"});
      target.querySelector("h1, h2")?.focus({preventScroll:true});
      moved = true;
    };
    try {
      await playFold(move, target.id === "top");
    } catch {
      // The destination remains available if the animation is interrupted.
    } finally {
      move();
      turnInProgress = false;
    }
  });
}
