(() => {
  const { body, reduced, goo, cursorTick } = window.TLAB; // shared.js

  [...document.querySelector(".chips").children].forEach((el, i) => el.style.setProperty("--n", i));

  // ---------- The word: our logo. Touch a letter and it melts for a moment, like the logo does in the intro ----------
  const letters = [...document.querySelectorAll(".word path")];
  let soft = null, melt = 0, goal = 0;
  function touch(el) {
    if (reduced) return;
    if (soft !== el) { soft = el; melt = 0; }
    goal = 1; stirY = 0; stir = Math.max(stir, 0.45);
    el.animate([{ transform: "none" }, { transform: "scale(1.05, 0.86)", offset: 0.3 }, { transform: "scale(0.98, 1.05)", offset: 0.62 }, { transform: "none" }], { duration: 620, easing: "ease-out" });
  }
  letters.forEach((el) => {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") touch(el); });
    el.addEventListener("click", () => touch(el));
  });
  function meltTick(dt) {
    if (!soft) return;
    melt += (goal - melt) * (1 - Math.exp(-dt * (goal ? 16 : 6)));
    if (goal && melt > 0.85) goal = 0;
    goo(melt * 0.8, false, soft);
    if (!goal && melt < 0.012) { goo(0, false, soft); soft = null; }
  }

  // ---------- Water: the word upside down, cut into stripes that get thinner with depth and sway ----------
  const pool = document.querySelector(".pool"), pen = pool.getContext("2d");
  const flat = document.createElement("canvas"), ink = flat.getContext("2d"); // the word as a picture, copied upside down into the pool
  const shapes = letters.map((el) => { const b = el.getBBox(); return { el, path: new Path2D(el.getAttribute("d")), x: b.x + b.width / 2, y: b.y + b.height }; });
  const SQUASH = 0.92; // the reflection is a little shorter than the word
  let W = 0, H = 0, dpr = 1, tall = 0, stir = 0, stirY = 0, moved = true;

  function measure() {
    const box = pool.getBoundingClientRect(), top = document.querySelector(".word").getBoundingClientRect().top;
    dpr = Math.min(2, devicePixelRatio || 1); W = box.width; H = box.height; tall = box.top - top;
    pool.width = Math.round(W * dpr); pool.height = Math.round(H * dpr);
    flat.width = pool.width; flat.height = Math.max(1, Math.round(tall * dpr));
    for (const svg of document.querySelectorAll(".word svg")) {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal, s = r.width / v.width, color = getComputedStyle(svg).color;
      shapes.forEach((q) => { if (svg.contains(q.el)) Object.assign(q, { color, s, ox: r.left - box.left - v.x * s, oy: r.top - top - v.y * s }); });
    }
    moved = true;
  }
  function stamp() { // draws the word, each letter as it looks right now
    const busy = shapes.some((q) => q.el.getAnimations().length);
    if (!busy && !moved) return;
    moved = busy;
    ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, flat.width, flat.height);
    for (const q of shapes) {
      const now = getComputedStyle(q.el);
      ink.setTransform(q.s * dpr, 0, 0, q.s * dpr, q.ox * dpr, q.oy * dpr);
      ink.translate(q.x, q.y); if (now.transform !== "none") { const m = new DOMMatrix(now.transform); ink.transform(m.a, m.b, m.c, m.d, m.e, m.f); } ink.translate(-q.x, -q.y);
      ink.globalAlpha = +now.opacity; ink.fillStyle = q.color; ink.fill(q.path);
    }
  }
  function water(t, dt) {
    if (!W) return;
    stamp();
    stir *= Math.exp(-dt * 1.6);
    pen.clearRect(0, 0, pool.width, pool.height);
    const gap = Math.max(6, Math.min(17, H / 11)), row = 1, k = 1 / SQUASH, calm = Math.min(1, 0.35 + H / 170); // calm: small letters sway less
    for (let y = 0; y < pool.height; y += row) {
      const d = y / dpr, deep = d / H, from = flat.height - (y + row) * k;
      if (from < 0) break;
      if (((d + t * 5) / gap) % 1 > 1.06 - deep * 0.98) continue; // the space between two stripes
      const near = Math.exp(-(((d - stirY) / 70) ** 2));
      const sway = calm * ((1 + 9 * deep) * Math.sin(d * 0.085 - t * 1.7) + 3 * deep * Math.sin(d * 0.21 + t * 2.3)) + stir * near * 12 * Math.sin(d * 0.16 - t * 9);
      pen.drawImage(flat, 0, from, flat.width, row * k, sway * dpr, y, flat.width, row);
    }
  }
  addEventListener("pointermove", (e) => {
    const y = e.clientY - pool.getBoundingClientRect().top;
    if (y < -10 || y > H + 20) return;
    stirY = y; stir = Math.min(1, stir + Math.hypot(e.movementX, e.movementY) / 260);
  });
  addEventListener("pointerdown", (e) => { const y = e.clientY - pool.getBoundingClientRect().top; if (y > -10 && y < H + 20) { stirY = y; stir = 1; } });
  addEventListener("resize", () => { measure(); if (reduced) water(0, 0); });

  // ---------- Start ----------
  measure();
  body.classList.add("ready");
  if (!reduced) {
    letters.forEach((el, i) => el.animate([{ transform: "translateY(40%) scaleY(0.6)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 800, delay: 60 + i * 45, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    setInterval(() => { if (!soft && !document.hidden) touch(letters[Math.floor(Math.random() * letters.length)]); }, 3200); // now and then one melts by itself
  }
  if (reduced) water(0, 0); // still water
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    cursorTick(dt, now); meltTick(dt);
    if (!reduced) water(now / 1000, dt);
    requestAnimationFrame(frame);
  });
})();
