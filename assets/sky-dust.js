(() => {
  const canvas = document.querySelector(".sky-particles");
  const painter = canvas?.getContext("2d");
  if (!painter) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const particles = Array.from({length:90}, (_, index) => ({
    x: (index * .618034) % 1,
    y: (index * index * .03717 + .31) % 1,
    depth: .18 + (index % 13) / 13,
    phase: index * 1.23
  }));
  let width, height, frame, targetX = 0, targetY = 0, offsetX = 0, offsetY = 0;
  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    painter.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function draw(milliseconds) {
    const time = milliseconds / 1000;
    offsetX += (targetX - offsetX) * .05;
    offsetY += (targetY - offsetY) * .05;
    painter.clearRect(0, 0, width, height);
    for (const {x,y,depth,phase} of particles) {
      const shimmer = .47 + .32 * Math.sin(time * .9 + phase);
      painter.fillStyle = `rgba(203,222,255,${shimmer * depth * .85})`;
      painter.beginPath();
      painter.arc(x * width + offsetX * depth + Math.sin(time * .14 + phase) * 8 * depth,
        y * height + offsetY * depth + Math.sin(time * .24 + phase) * 7 * depth, .36 + depth * .88, 0, 2 * Math.PI);
      painter.fill();
    }
    const progress = (time + 2) % 11 / 1.1;
    if (progress < 1) {
      const direction = Math.floor((time + 2) / 11) % 2;
      const x = width * (.13 + direction * .58 + progress * .24);
      const y = height * (.45 - direction * .26 + progress * .20);
      const tail = painter.createLinearGradient(x - 68, y - 24, x, y);
      tail.addColorStop(0, "transparent");
      tail.addColorStop(1, `rgba(222,235,255,${Math.sin(Math.PI * progress) * .74})`);
      painter.strokeStyle = tail;
      painter.beginPath();
      painter.moveTo(x - 68,y - 24);
      painter.lineTo(x,y);
      painter.stroke();
    }
    frame = requestAnimationFrame(draw);
  }
  function restart() {
    cancelAnimationFrame(frame);
    if (reduced.matches || document.hidden) painter.clearRect(0,0,width,height);
    else frame = requestAnimationFrame(draw);
  }
  addEventListener("resize", resize, {passive:true});
  addEventListener("pointermove", event => {
    targetX = (event.clientX / innerWidth - .5) * 36;
    targetY = (event.clientY / innerHeight - .5) * 26;
  }, {passive:true});
  document.addEventListener("visibilitychange", restart);
  reduced.addEventListener("change", restart);
  resize();
  restart();
})();
