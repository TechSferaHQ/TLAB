(() => {
  const { body, reduced, phone, clamp, mod, wordmarkTick, cursorTick } = window.TLAB; // shared.js

  // ---------- The shorts (edit this list) ----------
  // A real one looks like this (shape = width / height, a vertical short is 9 / 16):
  //   { title: "Name", by: "@theirname", link: "https://x.com/theirname/status/…", kind: "motion", shape: 9 / 16, image: "shorts/name.webp", video: "shorts/name.mp4" }
  // Opened, it shows "by" (the creator's username on X, Dribbble…, opening the original post) with the category under it.
  const kinds = [["design", "Design"], ["motion", "Motion"], ["interface", "Interface"], ["branding", "Branding"], ["illustration", "Illustration"]];
  const pieces = [
    { title: "Tilemoor", by: "@uixhassan", link: "https://x.com/uixhassan/status/2137575128129061244", kind: "design", shape: 1147 / 2048, image: "shorts/tilemoor-1.webp" },
    { title: "Widgets", by: "@tobiadonadon_", link: "https://x.com/tobiadonadon_/status/2137217882626941213", kind: "motion", shape: 1600 / 1200, image: "shorts/widgets.webp", video: "shorts/widgets.mp4" },
    { title: "Bento grid", by: "@marcelkargul", link: "https://x.com/marcelkargul/status/2137693173061464281", kind: "design", shape: 2047 / 1692, image: "shorts/bento-1.webp" },
    { title: "Deep tech", by: "@piyushsphere", link: "https://x.com/piyushsphere/status/2137182979013394763", kind: "design", shape: 1638 / 2048, image: "shorts/deeptech-2.webp" },
    { title: "Calm dashboard", by: "@design_josim", link: "https://x.com/design_josim/status/2137223891840024665", kind: "motion", shape: 1080 / 1350, image: "shorts/dashboard.webp", video: "shorts/dashboard.mp4" },
    { title: "Footer", by: "@hussain_mu20778", link: "https://x.com/hussain_mu20778/status/2137461446015582598", kind: "design", shape: 2048 / 1372, image: "shorts/footer.webp" },
    { title: "Dashboard, before and after", by: "@stopslopai", link: "https://x.com/stopslopai/status/2137500366803714526", kind: "motion", shape: 1546 / 1546, image: "shorts/unslop.webp", video: "shorts/unslop.mp4" },
    { title: "Tilemoor", by: "@uixhassan", link: "https://x.com/uixhassan/status/2137575128129061244", kind: "design", shape: 1330 / 2048, image: "shorts/tilemoor-2.webp" },
    { title: "Deep tech", by: "@piyushsphere", link: "https://x.com/piyushsphere/status/2137182979013394763", kind: "design", shape: 2048 / 1152, image: "shorts/deeptech-1.webp" },
    { title: "Bento grid", by: "@marcelkargul", link: "https://x.com/marcelkargul/status/2137693173061464281", kind: "design", shape: 2047 / 1692, image: "shorts/bento-2.webp" },
    { title: "Workflow builder", by: "@pankajstwt", link: "https://x.com/pankajstwt/status/2137803127655170164", kind: "motion", shape: 1600 / 1200, image: "shorts/workflow.webp", video: "shorts/workflow.mp4" },
    { title: "Deep tech", by: "@piyushsphere", link: "https://x.com/piyushsphere/status/2137182979013394763", kind: "design", shape: 2047 / 1989, image: "shorts/deeptech-3.webp" },
    { title: "Brand system", by: "@marcelkargul", link: "https://x.com/marcelkargul/status/2108228444563665356", kind: "motion", shape: 1252 / 900, image: "shorts/brand-system.webp", video: "shorts/brand-system.mp4" },
    { title: "Bento grid", by: "@marcelkargul", link: "https://x.com/marcelkargul/status/2137693173061464281", kind: "design", shape: 2047 / 1692, image: "shorts/bento-4.webp" },
    { title: "Tilemoor", by: "@uixhassan", link: "https://x.com/uixhassan/status/2137575128129061244", kind: "design", shape: 1231 / 2048, image: "shorts/tilemoor-4.webp" },
    { title: "Deep tech", by: "@piyushsphere", link: "https://x.com/piyushsphere/status/2137182979013394763", kind: "design", shape: 1638 / 2048, image: "shorts/deeptech-4.webp" },
    { title: "Bento grid", by: "@marcelkargul", link: "https://x.com/marcelkargul/status/2137693173061464281", kind: "design", shape: 2047 / 1692, image: "shorts/bento-3.webp" },
    { title: "Tilemoor", by: "@uixhassan", link: "https://x.com/uixhassan/status/2137575128129061244", kind: "design", shape: 1561 / 2047, image: "shorts/tilemoor-3.webp" },
  ];

  // The video of a piece, silent and on repeat. Returns the function that stops it.
  function play(p, into) {
    if (reduced || !p.video) return () => {};
    const v = Object.assign(document.createElement("video"), { src: p.video, muted: true, loop: true, playsInline: true, autoplay: true, poster: p.image });
    into.appendChild(v);
    return () => v.remove();
  }
  const still = (p) => { const i = new Image(); i.src = p.image; i.alt = ""; i.draggable = false; return i; };

  // ---------- The wall: endless in every direction ----------
  const wall = document.querySelector(".wall");
  const at = { x: 0, y: 0, tx: 0, ty: 0 }; // where the wall is, and where it is heading
  let size, layout, cells = [], bands = [], sorted = false, hold = null, coast = null, dragged = false, travelled = 0, touched = 0;

  // Widths are counted in grid columns: wide pieces go in the wide columns, tall pieces in the narrow ones
  const lines = document.querySelector(".grid").children;
  function sizes() {
    const a = lines[0].getBoundingClientRect(), gap = lines[1].getBoundingClientRect().left - a.right, col = a.width;
    const mix = phone.matches ? ["w1.5", "t1.1", "w1.8", "t1"] : innerWidth <= 1024 ? ["w2.6", "t1.8", "w2.2", "t1.5"] : ["w2.1", "t1.3", "w1.6", "t1.1", "w1.8"];
    return { mix, wide: (span) => span * col + (span - 1) * gap, gap, col: col + gap, left: a.left, row: phone.matches ? 100 : innerWidth <= 1024 ? 130 : 1.4 * col, band: phone.matches ? 44 : 60 };
  }

  // Every tile has the shape of its own piece, so nothing is cut off.
  // Mix: columns of different widths, and every column repeats on its own. Sort: a row per kind, one height, and every row repeats on its own.
  function plan() {
    const { gap } = size, out = [], heads = [];
    if (!sorted) {
      const group = { w: [], t: [] }, next = { w: 0, t: 0 }, cols = [];
      pieces.forEach((p, i) => group[p.shape >= 1 ? "w" : "t"].push(i));
      let loopX = 0;
      const need = innerWidth + Math.max(...size.mix.map((m) => size.wide(+m.slice(1)))) + 2 * gap;
      while (loopX < need || cols.length % size.mix.length) {
        const m = size.mix[cols.length % size.mix.length], w = size.wide(+m.slice(1)), g = group[m[0]].length ? m[0] : m[0] === "w" ? "t" : "w";
        cols.push({ g, w, x: loopX }); loopX += w + gap;
      }
      cols.forEach((c, k) => {
        const g = group[c.g], least = Math.ceil(g.length / cols.filter((o) => o.g === c.g).length), mine = [];
        let y = 0, tallest = 0;
        while (mine.length < least || y < innerHeight + tallest + 2 * gap) {
          const p = g[next[c.g]++ % g.length], h = c.w / pieces[p].shape;
          mine.push({ p, x: c.x, y, w: c.w, h, loopX }); y += h + gap; tallest = Math.max(tallest, h);
        }
        const shift = [0, 0.55, 0.3, 0.8, 0.45][k % 5] * mine[0].h; // the columns start at different heights
        mine.forEach((o) => out.push({ ...o, y: o.y - shift, loopY: y }));
      });
      return { cells: out, heads };
    }
    const h = size.row, tall = h + gap + size.band, groups = kinds.map(([k]) => pieces.flatMap((p, i) => p.kind === k ? [i] : [])), used = kinds.map((k, i) => i).filter((i) => groups[i].length);
    const n = used.length * Math.ceil((innerHeight + tall) / (used.length * tall));
    for (let r = 0; r < n; r++) {
      const k = used[r % used.length], g = groups[k], mine = [];
      heads.push({ k, count: g.length, y: r * tall, again: r >= used.length });
      let x = 0, widest = 0;
      while (mine.length % g.length || x < innerWidth + widest + 2 * gap) {
        const p = g[mine.length % g.length], w = h * pieces[p].shape;
        mine.push({ p, x, y: r * tall + size.band, w, h }); x += w + gap; widest = Math.max(widest, w);
      }
      mine.forEach((o) => out.push({ ...o, loopX: x, loopY: n * tall }));
    }
    return { cells: out, heads, loop: n * tall, step: tall };
  }

  function build() {
    size = sizes(); layout = plan(); wall.textContent = "";
    const seen = new Set();
    cells = layout.cells.map((c) => {
      const p = pieces[c.p], el = document.createElement("button"), pic = document.createElement("span");
      el.type = "button"; el.className = "work"; pic.className = "pic";
      el.style.width = c.w.toFixed(1) + "px"; el.style.height = c.h.toFixed(1) + "px";
      el.setAttribute("aria-label", `${p.title} by ${p.by}`);
      if (seen.has(c.p)) { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); }
      seen.add(c.p);
      pic.appendChild(still(p)); el.appendChild(pic); wall.appendChild(el);
      const cell = { ...c, el, pic, stop: null };
      el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !hold && !cell.stop) cell.stop = play(p, pic); });
      el.addEventListener("pointerleave", () => { if (cell.stop) { cell.stop(); cell.stop = null; } });
      el.addEventListener("click", (e) => { if (e.detail === 0 || !dragged) open(cell); });
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) reveal(el); });
      return cell;
    });
    bands = layout.heads.map((h) => {
      const el = document.createElement("div");
      el.className = "kind"; el.innerHTML = `<span class="t">${kinds[h.k][1]}</span><span class="n t">${String(h.count).padStart(2, "0")}</span>`;
      if (h.again) el.setAttribute("aria-hidden", "true");
      wall.appendChild(el);
      return { ...h, el };
    });
  }

  function home() {
    coast = hold = null;
    at.x = at.tx = size.left;
    at.y = at.ty = sorted ? (phone.matches ? 112 : 195) : (phone.matches ? 150 : 260);
  }

  function place() {
    const { gap } = size;
    for (const c of cells) {
      const w = c.w + gap, h = c.h + gap, x = mod(c.x + at.x + w, c.loopX) - w, y = mod(c.y + at.y + h, c.loopY) - h;
      const seen = x > -c.w && x < innerWidth && y > -c.h && y < innerHeight;
      if (seen !== c.seen) { c.seen = seen; c.el.style.visibility = seen ? "" : "hidden"; }
      if (!seen) continue;
      c.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
    for (const b of bands) {
      const y = mod(b.y + at.y + layout.step, layout.loop) - layout.step;
      b.el.style.visibility = y < innerHeight ? "" : "hidden";
      b.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    }
  }

  // Tiles come in one after another, starting from the middle of the screen
  function enter() {
    if (reduced) return;
    const far = (el) => { const r = el.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - innerWidth / 2, r.y + r.height / 2 - innerHeight / 2); };
    cells.filter((c) => c.seen).map((c) => [c.el, far(c.el)]).sort((a, b) => a[1] - b[1]).forEach(([el], i, all) =>
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 80 + 600 * i / all.length, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    bands.forEach((b) => b.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 200, fill: "backwards" }));
  }

  function wallTick(dt, now) {
    const x0 = at.x, y0 = at.y;
    if (coast) { // after a flick: 0.9s, slowing down
      const k = 1 - Math.pow(1 - clamp((now - coast.t0) / 900, 0, 1), 3), dx = coast.dx * (k - coast.k), dy = coast.dy * (k - coast.k);
      at.x += dx; at.tx += dx; at.y += dy; at.ty += dy; coast.k = k;
      if (k >= 1) coast = null;
    }
    if (!sorted && !hold && !coast && !shown && now - touched > 140) at.tx = size.left + Math.round((at.tx - size.left) / size.col) * size.col; // come to rest on a column
    if (!hold) {
      const e = reduced ? 1 : 1 - Math.pow(0.88, dt * 60); // 12% of the way each 60th of a second
      at.x += (at.tx - at.x) * e; at.y += (at.ty - at.y) * e;
    }
    if (at.x !== x0 || at.y !== y0) place();
    travelled += Math.min(Math.hypot(at.x - at.px || 0, at.y - at.py || 0), 400) / 160;
    at.px = at.x; at.py = at.y;
  }

  wall.addEventListener("wheel", (e) => {
    e.preventDefault();
    const u = e.deltaMode === 1 ? 16 : 1, side = e.shiftKey && !e.deltaX;
    coast = null; touched = performance.now();
    at.tx -= (side ? e.deltaY : e.deltaX) * u * 0.8; at.ty -= (side ? 0 : e.deltaY) * u * 0.8;
  }, { passive: false });

  wall.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const id = e.pointerId;
    hold = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, trail: [[e.timeStamp, e.clientX, e.clientY]] };
    coast = null; dragged = false; at.tx = at.x; at.ty = at.y;
    const move = (v) => {
      if (v.pointerId !== id || !hold) return;
      const dx = v.clientX - hold.x, dy = v.clientY - hold.y;
      hold.x = v.clientX; hold.y = v.clientY;
      at.x += dx; at.tx += dx; at.y += dy; at.ty += dy;
      if (dx || dy) place();
      if (!dragged && Math.hypot(v.clientX - hold.x0, v.clientY - hold.y0) > 6) { dragged = true; body.classList.add("dragging"); }
      hold.trail.push([v.timeStamp, v.clientX, v.clientY]);
      while (hold.trail.length > 2 && v.timeStamp - hold.trail[0][0] > 100) hold.trail.shift();
    };
    const up = (v) => {
      if (v.pointerId !== id) return;
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      body.classList.remove("dragging");
      if (!hold) return;
      const a = hold.trail[0], b = hold.trail[hold.trail.length - 1], s = (b[0] - a[0]) / 1000;
      hold = null;
      if (!dragged || reduced || s <= 0 || v.timeStamp - b[0] > 100) return;
      let vx = (b[1] - a[1]) / s, vy = (b[2] - a[2]) / s;
      const speed = Math.hypot(vx, vy), k = Math.min(1, 4000 / speed) * 0.3; // starts the coast at the hand's speed
      if (speed > 40) coast = { dx: vx * k, dy: vy * k, k: 0, t0: performance.now() };
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });

  wall.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [120, 0], ArrowRight: [-120, 0], ArrowUp: [0, 120], ArrowDown: [0, -120] }[e.key];
    if (d) { e.preventDefault(); coast = null; at.tx += Math.sign(d[0]) * size.col; at.ty += d[1]; }
  });
  function reveal(el) { // keep the tile reached with Tab on screen
    const r = el.getBoundingClientRect(), t = phone.matches ? 110 : 160;
    if (r.left < 24) at.tx += 24 - r.left; else if (r.right > innerWidth - 24) at.tx -= r.right - innerWidth + 24;
    if (r.top < t) at.ty += t - r.top; else if (r.bottom > innerHeight - 90) at.ty -= r.bottom - innerHeight + 90;
  }

  // ---------- MIX / SORT ----------
  const opts = [...document.querySelectorAll(".toggle .opt")];
  opts.forEach((o) => o.addEventListener("click", () => {
    const v = o.dataset.view === "sort";
    if (v === sorted) return;
    sorted = v;
    if (view.classList.contains("open")) shut();
    opts.forEach((b) => b.setAttribute("aria-pressed", String(b === o)));
    body.classList.toggle("sort-on", v);
    const swap = () => { build(); home(); place(); enter(); };
    if (reduced) return swap();
    wall.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-out" }).onfinish = swap;
  }));

  // ---------- Opening a piece: it grows out of its tile, and shrinks back into it ----------
  const view = document.querySelector(".view"), back = view.querySelector(".view-back"), media = view.querySelector(".view-media"), words = view.querySelector(".view-words"), closeBtn = view.querySelector(".view-close");
  const GROW = "cubic-bezier(0.23, 1, 0.32, 1)";
  let shown = null; // { cell, stop }

  function fitView(p) {
    const top = phone.matches ? 104 : 116, under = phone.matches ? 150 : 170;
    const w = Math.min(innerWidth - 32, 1040, Math.max(120, innerHeight - top - under) * p.shape), h = w / p.shape;
    const y = top + Math.max(0, (innerHeight - top - under - h) / 2);
    Object.assign(media.style, { width: w + "px", height: h + "px", left: (innerWidth - w) / 2 + "px", top: y + "px" });
    words.style.top = y + h + 18 + "px";
  }
  const frames = (cell) => {
    const r = cell.el.getBoundingClientRect(), w = media.offsetWidth, h = media.offsetHeight;
    const s = Math.max(r.width / w, r.height / h); // the size of the picture in its tile
    const x = r.x + r.width / 2 - (media.offsetLeft + w / 2), y = r.y + r.height / 2 - (media.offsetTop + h / 2);
    return [
      { transform: `translate(${x}px,${y}px) scale(${s})`, clipPath: `inset(${(h - r.height / s) / 2}px ${(w - r.width / s) / 2}px round ${14 / s}px)` },
      { transform: "translate(0px,0px) scale(1)", clipPath: "inset(0px 0px round 20px)" },
    ];
  };

  // The other tiles fade away and leave only the grid
  let fade = null;
  function fadeWall(a, b) { if (fade) fade.cancel(); fade = wall.animate([{ opacity: a }, { opacity: b }], { duration: 360, easing: "ease-out", fill: b ? "none" : "forwards" }); }

  function open(cell) {
    if (shown) return;
    const p = pieces[cell.p];
    coast = null; at.tx = at.x; at.ty = at.y;
    if (cell.stop) { cell.stop(); cell.stop = null; }
    media.textContent = ""; media.appendChild(still(p));
    const who = document.createElement(p.link ? "a" : "span");
    who.textContent = p.by;
    if (p.link) { who.href = p.link; who.target = "_blank"; who.rel = "noopener"; }
    view.querySelector("h2").replaceChildren(who);
    view.querySelector(".view-kind").textContent = kinds.find(([k]) => k === p.kind)[1];
    view.hidden = false; fitView(p);
    shown = { cell, stop: play(p, media) };
    const fr = frames(cell);
    cell.el.style.opacity = "0";
    wall.inert = true; body.classList.add("viewing");
    void view.offsetWidth; view.classList.add("open");
    closeBtn.focus({ preventScroll: true });
    if (reduced) { wall.style.opacity = "0"; return; }
    media.animate(fr, { duration: 560, easing: GROW });
    fadeWall(1, 0);
  }
  function shut() {
    if (!shown || shown.leaving) return;
    const { cell, stop } = shown;
    shown.leaving = true;
    view.classList.remove("open"); body.classList.remove("viewing");
    const done = () => {
      stop(); wall.style.opacity = ""; cell.el.style.opacity = ""; view.hidden = true; wall.inert = false; shown = null; media.textContent = "";
      if (cell.el.isConnected) cell.el.focus({ preventScroll: true });
    };
    if (reduced || !cell.el.isConnected) return done();
    fadeWall(0, 1);
    const go = media.animate(frames(cell).reverse(), { duration: 380, easing: GROW, fill: "forwards" });
    go.onfinish = () => { done(); go.cancel(); };
  }
  closeBtn.addEventListener("click", shut);
  back.addEventListener("click", shut);
  addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); });

  // ---------- Start ----------
  let lastW = innerWidth, last = performance.now();
  build(); home(); place();
  addEventListener("resize", () => {
    if (shown) fitView(pieces[shown.cell.p]);
    if (!shown && innerWidth !== lastW) { lastW = innerWidth; build(); home(); place(); } else place();
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { body.classList.add("ready"); enter(); });
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    wallTick(dt, now); cursorTick(dt, now); wordmarkTick(dt, travelled);
    requestAnimationFrame(frame);
  });
})();
