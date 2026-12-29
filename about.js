(() => {
  const { body, reduced, cursorTick } = window.TLAB; // shared.js
  document.querySelectorAll(".about .w").forEach((el, i) => el.style.setProperty("--n", i));

  // ---------- The figure ----------
  // Each shape: [path, is it orange] on a 24 x 24 board, and how much to enlarge it
  const shapes = [
    { zoom: 1.06, parts: [["M10.2501 6.25916L3.36673 9.47137L1.75 21.1915L8.4328 14.5092L7.4215 13.4978L8.47904 12.4404L11.5589 15.5206L10.5014 16.578L9.49023 15.5667L2.8065 22.25L14.5291 20.6336L17.7413 13.7503L10.2501 6.25916Z"], ["M15.0518 1.96901C14.8985 1.81574 14.6863 1.73652 14.4701 1.75188C14.2539 1.76725 14.0549 1.87569 13.9249 2.0491L11.4512 5.34738L18.6525 12.5487L21.9508 10.075C22.1242 9.9449 22.2326 9.74599 22.248 9.52977C22.2633 9.31355 22.1841 9.1013 22.0308 8.94802L15.0518 1.96901Z", 1]] },
    { zoom: 1.2, parts: [["M6.05782 7.34961L7.57633 8.65119L5.13416 11.5004L7.57633 14.3496L6.05782 15.6512L2.5 11.5004Z"], ["M8.25 19.9035L13.8419 3.5L15.7508 4.09655L10.159 20.5Z", 1], ["M18.8668 11.5004L16.4246 8.65119L17.9432 7.34961L21.501 11.5004L17.9432 15.6512L16.4246 14.3496Z"]] },
    { zoom: 1, parts: [["M1.25 1.25H10.75V10.75H1.25Z"], ["M13.25 1.25H22.75V10.75H13.25Z", 1], ["M1.25 13.25H10.75V22.75H1.25Z"], ["M13.25 13.25H22.75V22.75H13.25Z"]] },
  ];
  const N = 30, INK = [20, 20, 20], HOT = [248, 70, 32];
  const canvas = document.querySelector(".pixels"), g = canvas.getContext("2d"), figure = document.querySelector(".figure");
  const boards = shapes.map(({ zoom, parts }) => {
    const paths = parts.map(([d, hot]) => [new Path2D(d), hot ? 1 : 0]), cells = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const u = ((x + 0.5) / N * 24 - 12) / zoom + 12, v = ((y + 0.5) / N * 24 - 12) / zoom + 12;
      const hit = paths.find(([p]) => g.isPointInPath(p, u, v));
      if (hit) cells.push([x, y, hit[1]]);
    }
    return cells;
  });
  // Every shape uses all the squares; where a shape needs fewer, some sit exactly on top of each other
  const count = Math.max(...boards.map((b) => b.length));
  const dots = Array.from({ length: count }, () => ({ x: 0, y: 0, vx: 0, vy: 0, s: 0, h: 0, wait: 0, cell: null }));
  let box = { x: 0, y: 0, c: 10 }, W = 0, H = 0, shape = -1, awake = true;
  const measure = () => {
    const m = canvas.getBoundingClientRect(), f = figure.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = m.width; H = m.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c = Math.max(4, Math.floor(f.width / N)); // whole pixels, so every square is crisp
    const next = { x: Math.round(f.left - m.left + (f.width - c * N) / 2), y: Math.round(f.top - m.top + (f.height - c * N) / 2), c };
    if (shape >= 0) dots.forEach((d) => { d.x = next.x + d.cell[0] * c; d.y = next.y + d.cell[1] * c; d.vx = d.vy = 0; });
    canvas.parentElement.style.setProperty("--from", `${next.y + c + 1}px`); // the pen fills rows 1 to 27 of the board
    canvas.parentElement.style.setProperty("--tall", `${c * 27 - 2}px`);
    box = next; awake = true;
  };
  const form = (i) => {
    const cells = boards[i], first = shape < 0; shape = i;
    dots.forEach((d, k) => {
      d.cell = cells[Math.floor(k * cells.length / count)];
      d.wait = reduced ? 0 : first ? 0.2 + (d.cell[0] + d.cell[1]) / N * 0.45 + Math.random() * 0.15 : Math.random() * 0.28 + (d.cell[1] / N) * 0.22;
      if (first || reduced) { d.x = box.x + d.cell[0] * box.c; d.y = box.y + d.cell[1] * box.c; d.h = d.cell[2]; if (reduced) d.s = 1; }
    });
    awake = true;
  };
  // The pointer pushes the squares apart; they turn orange while they are away from their place
  const mouse = { x: -999, y: -999 };
  if (!reduced) addEventListener("pointermove", (e) => { const m = canvas.getBoundingClientRect(); mouse.x = e.clientX - m.left; mouse.y = e.clientY - m.top; awake = true; });
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") { mouse.x = -999; awake = true; } });
  document.documentElement.addEventListener("pointerleave", () => { mouse.x = -999; awake = true; });
  const draw = (dt) => {
    if (!awake) return;
    awake = false;
    const { c } = box, reach = c * 5.5;
    g.clearRect(0, 0, W, H);
    for (const d of dots) {
      const tx = box.x + d.cell[0] * c, ty = box.y + d.cell[1] * c;
      if (d.wait > 0) { d.wait -= dt; awake = true; }
      else {
        if (d.s < 1) d.s = Math.min(1, d.s + dt * 4);
        let ax = (tx - d.x) * 95 - d.vx * 15, ay = (ty - d.y) * 95 - d.vy * 15;
        const mx = d.x + c / 2 - mouse.x, my = d.y + c / 2 - mouse.y, r = Math.hypot(mx, my) || 1;
        if (r < reach) { const f = (1 - r / reach) * c * 620; ax += mx / r * f; ay += my / r * f; }
        d.vx += ax * dt; d.vy += ay * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      }
      const off = Math.hypot(tx - d.x, ty - d.y), away = Math.min(1, off / (c * 1.5));
      const heat = Math.max(d.cell[2], away > 0.35 ? away : 0);
      d.h += (heat - d.h) * Math.min(1, dt * 9);
      if (off < 0.2 && Math.abs(d.vx) + Math.abs(d.vy) < 2 && d.wait <= 0) { d.x = tx; d.y = ty; d.vx = d.vy = 0; if (Math.abs(heat - d.h) < 0.01) d.h = heat; }
      if (d.x !== tx || d.y !== ty || d.h !== heat || d.s < 1) awake = true;
      const size = (c - 2) * d.s;
      if (size <= 0) continue;
      g.fillStyle = `rgb(${INK.map((v, n) => Math.round(v + (HOT[n] - v) * d.h))})`;
      g.fillRect(d.x + (c - size) / 2, d.y + (c - size) / 2, size, size);
    }
  };

  // ---------- The shapes take turns; pointing at design, build or PRODUCTS shows its shape and holds it ----------
  const keys = [...document.querySelectorAll("[data-shape]")];
  let held = false, timer = 0;
  const show = (i) => {
    clearTimeout(timer);
    if (!held && !reduced) timer = setTimeout(() => show((shape + 1) % 3), 3400);
    if (i === shape) return;
    form(i);
  };
  keys.forEach((k) => {
    k.addEventListener("pointerenter", (e) => { held = e.pointerType === "mouse"; show(+k.dataset.shape); });
    k.addEventListener("pointerleave", () => { held = false; show(shape); });
    k.addEventListener("focus", () => show(+k.dataset.shape));
  });

  measure(); show(0);
  addEventListener("resize", measure);
  if (document.fonts) document.fonts.ready.then(measure);
  body.classList.add("ready", "in");
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    cursorTick(dt, now);
    draw(Math.min(dt, 1 / 30));
    requestAnimationFrame(frame);
  });
})();
