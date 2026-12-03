"use strict";

function followLegacyLink() {
  const match = /^#project-([a-z0-9-]+)$/.exec(location.hash);
  if (!match) return;
  const entry = [...document.querySelectorAll("[data-work]")].find(link => link.dataset.work === match[1]);
  if (entry) location.replace(entry.href);
}
followLegacyLink();
window.addEventListener("hashchange", followLegacyLink);
