"use strict";

const get = (id) => document.getElementById(id);
const canvas = get("sky");
const context = canvas.getContext("2d", { alpha: false });
const frame = context.createImageData(canvas.width, canvas.height);
const halfField = NFWPhysics.imagePlaneHalfArcsec;
const maxRadius = Math.SQRT2 * halfField;
const profile = new Float64Array(4097);
let lastMass;
let scheduled = false;

function updateProfile(mass) {
  const lens = NFWPhysics.snapshot(mass);
  for (let i = 1; i < profile.length; i++) {
    const radius = i * maxRadius / (profile.length - 1);
    profile[i] = 1 - NFWPhysics.sphericalDeflectionArcsec(radius, lens.scales) / radius;
  }
  profile[0] = profile[1];
  get("radius").textContent = lens.thetaEArcsec.toFixed(2) + "″";
  get("mOut").textContent = (lens.scales.m200MSun / 1e14).toFixed(2) + " × 10¹⁴ M☉";
}

function draw() {
  scheduled = false;
  const mass = Number(get("mass").value);
  const beta = Number(get("offset").value);
  const sigma = Number(get("width").value);
  if (lastMass !== mass) {
    updateProfile(mass);
    lastMass = mass;
  }
  get("bOut").textContent = beta.toFixed(2) + "″";
  get("wOut").textContent = sigma.toFixed(2) + "″";
  const scale = 2 * halfField / canvas.width;
  const middle = (canvas.width - 1) / 2;
  let pos = 0;
  for (let y = 0; y < canvas.height; y++) {
    const ty = (middle - y) * scale;
    for (let x = 0; x < canvas.width; x++) {
      const tx = (x - middle) * scale;
      const radius = Math.sqrt(tx * tx + ty * ty);
      const t = radius / maxRadius * (profile.length - 1);
      const index = Math.floor(t);
      const f = profile[index] + (profile[index + 1] - profile[index]) * (t - index);
      const bx = tx * f - beta, by = ty * f;
      const brightness = Math.exp(-(bx * bx + by * by) / (2 * sigma * sigma));
      const marker = Math.exp(-radius / 1.55);
      frame.data[pos++] = 7 + 173 * brightness + 150 * marker;
      frame.data[pos++] = 11 + 213 * brightness + 92 * marker;
      frame.data[pos++] = 19 + 233 * brightness + 44 * marker;
      frame.data[pos++] = 255;
    }
  }
  context.putImageData(frame, 0, 0);
}

document.querySelectorAll("input").forEach(input => input.addEventListener("input", () => {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(draw);
  }
}));
draw();
