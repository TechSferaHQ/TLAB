(() => {
  const { body, reduced, phone, clamp, mod, wordmarkTick, cursorTick } = window.TLAB; // shared.js

  // ---------- The shorts (edit this list) ----------
  // A real one looks like this (shape = width / height, a vertical short is 9 / 16):
  //   { title: "Name", by: "@theirname", link: "https://x.com/theirname/status/…", kind: "motion", shape: 9 / 16, image: "shorts/name.webp", video: "shorts/name.mp4" }
  // Opened, it shows "by" (the creator's username on X, Dribbble…, opening the original post) with the category under it.
  // Everything below is a sample drawn in code (see "Sample art"), to be replaced.
  const kinds = [["motion", "Motion"], ["interface", "Interface"], ["branding", "Branding"], ["illustration", "Illustration"]];
  const K = "#141414", O = "#f84620", Y = "#e4f222", G = "#838383", D = "#d9d9d9", W = "#fafafa";
  const V = 9 / 16;
  const pieces = [
    { title: "Orbit", kind: "motion", shape: V, art: ["orbit", K, O, W] },
    { title: "Toggles", kind: "interface", shape: 4 / 3, art: ["toggles", D, K, O] },
    { title: "Sparkle", kind: "branding", shape: 1, art: ["spark", O, W] },
    { title: "Hills", kind: "illustration", shape: V, art: ["hills", Y, K, G] },
    { title: "Ripple", kind: "motion", shape: V, art: ["ripple", Y, K] },
    { title: "Player", kind: "interface", shape: V, art: ["player", K, Y, G] },
    { title: "Quarters", kind: "branding", shape: 4 / 3, art: ["quarters", W, K, O, Y] },
    { title: "Halftone", kind: "illustration", shape: 1, art: ["halftone", D, K] },
    { title: "Equalizer", kind: "motion", shape: V, art: ["bars", O, K] },
    { title: "Stack", kind: "interface", shape: V, art: ["stack", W, [K, Y, G, O]] },
    { title: "Stripes", kind: "branding", shape: 1, art: ["stripes", K, W] },
    { title: "Sunset", kind: "illustration", shape: V, art: ["sun", K, O, G] },
    { title: "Checker", kind: "motion", shape: 1, art: ["checker", W, K, O] },
    { title: "Sliders", kind: "interface", shape: 4 / 3, art: ["sliders", Y, K] },
    { title: "Constellation", kind: "branding", shape: V, art: ["sparks", K, Y] },
    { title: "Night hills", kind: "illustration", shape: 4 / 3, art: ["hills", K, G, D] },
    { title: "Slow orbit", kind: "motion", shape: 4 / 3, art: ["orbit", W, K, O] },
    { title: "Dark toggles", kind: "interface", shape: V, art: ["toggles", K, G, Y] },
    { title: "Quarters, orange", kind: "branding", shape: 1, art: ["quarters", O, W, K, D] },
    { title: "Dots", kind: "illustration", shape: V, art: ["halftone", O, W] },
    { title: "Waves", kind: "motion", shape: V, art: ["waves", D, K] },
    { title: "Soft player", kind: "interface", shape: 1, art: ["player", D, K, G] },
    { title: "Sparkle, lime", kind: "branding", shape: V, art: ["spark", Y, K] },
    { title: "Morning", kind: "illustration", shape: 4 / 3, art: ["sun", D, Y, K] },
  ];

  // ---------- Sample art: every drawing takes the time in seconds, so it can play on hover ----------
  const TAU = Math.PI * 2;
  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
  const pill = (c, x, y, w, h, r = h / 2) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const star = (c, x, y, r, a = 0) => {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r);
    for (let i = 1; i <= 4; i++) { const q = i * TAU / 4 - TAU / 4, m = q - TAU / 8; c.quadraticCurveTo(Math.cos(m) * r * 0.12, Math.sin(m) * r * 0.12, Math.cos(q) * r, Math.sin(q) * r); }
    c.fill(); c.restore();
  };
  // c: canvas, w/h: size, m: the shorter side, t: seconds, then the colours
  const art = {
    orbit(c, w, h, m, t, a, b) {
      c.strokeStyle = b; c.globalAlpha = 0.35; c.lineWidth = m * 0.004;
      for (let i = 1; i < 5; i++) { c.beginPath(); c.arc(w / 2, h / 2, m * 0.1 * i, 0, TAU); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = a; dot(c, w / 2, h / 2, m * 0.055);
      for (let i = 1; i < 5; i++) { const q = i * 2.1 + t * (1.9 / i); c.fillStyle = i % 2 ? b : a; dot(c, w / 2 + Math.cos(q) * m * 0.1 * i, h / 2 + Math.sin(q) * m * 0.1 * i, m * (0.022 + i * 0.007)); }
    },
    ripple(c, w, h, m, t, a) {
      c.strokeStyle = a;
      for (let i = 0; i < 9; i++) { const p = ((i + t * 0.9) % 9) / 9; c.lineWidth = m * 0.045 * (1 - p); c.beginPath(); c.arc(w / 2, h / 2, p * m * 0.62, 0, TAU); c.stroke(); }
    },
    bars(c, w, h, m, t, a) {
      c.fillStyle = a; const n = 9, s = m * 0.8 / n, x0 = w / 2 - m * 0.4;
      for (let i = 0; i < n; i++) { const l = m * (0.16 + 0.44 * Math.abs(Math.sin(i * 0.9 + t * 2.6) * Math.cos(i * 0.37 - t))); pill(c, x0 + i * s + s * 0.18, h / 2 - l / 2, s * 0.64, l); }
    },
    checker(c, w, h, m, t, a, b) {
      const n = 6, s = m / n;
      for (let y = 0; y < Math.ceil(h / s); y++) for (let x = 0; x < Math.ceil(w / s); x++) {
        if ((x + y) % 2) continue;
        const k = Math.cos(t * 2 - (x + y) * 0.35); c.fillStyle = k < 0 ? b : a;
        c.fillRect(x * s + s / 2 - Math.abs(k) * s / 2, y * s, Math.abs(k) * s, s);
      }
    },
    waves(c, w, h, m, t, a) {
      c.strokeStyle = a; c.lineWidth = m * 0.012;
      for (let y = -1; y < h / (m * 0.06) + 1; y++) { c.beginPath(); for (let x = 0; x <= w; x += 6) { const v = y * m * 0.06 + Math.sin(x / m * 7 + y * 0.35 + t * 2) * m * 0.035 * Math.sin(y * 0.2 + t * 0.5); x ? c.lineTo(x, v) : c.moveTo(x, v); } c.stroke(); }
    },
    toggles(c, w, h, m, t, a, b) {
      const th = m * 0.17, tw = th * 1.9;
      for (let i = 0; i < 3; i++) {
        const k = clamp(Math.sin(t * 2 + i * 1.7 + 1) * 3 + 0.5, 0, 1), x = w / 2 - tw / 2, y = h / 2 + (i - 1) * th * 1.4 - th / 2;
        c.fillStyle = k > 0.5 ? b : a; pill(c, x, y, tw, th); c.fillStyle = W; dot(c, x + th / 2 + k * (tw - th), y + th / 2, th * 0.4);
      }
    },
    player(c, w, h, m, t, a, b) {
      const y = h / 2 - m * 0.08; c.fillStyle = b; dot(c, w / 2, y, m * 0.27);
      c.save(); c.translate(w / 2, y); c.rotate(t * 1.2); c.fillStyle = a; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, m * 0.27, -0.5, 0.5); c.fill(); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, m * 0.27, 2.64, 3.64); c.fill(); c.restore();
      c.fillStyle = W; dot(c, w / 2, y, m * 0.06);
      c.fillStyle = b; pill(c, w / 2 - m * 0.3, y + m * 0.37, m * 0.6, m * 0.022); c.fillStyle = a; pill(c, w / 2 - m * 0.3, y + m * 0.37, m * 0.6 * ((0.4 + t * 0.12) % 1), m * 0.022);
    },
    stack(c, w, h, m, t, cols) {
      for (let i = 4; i >= 0; i--) {
        const p = i - (t * 0.6) % 1, q = Math.max(p, -1), s = m * (0.66 - q * 0.075), y = h / 2 + m * 0.12 - q * m * 0.11 + (q < 0 ? q * q * m * 0.9 : 0);
        c.globalAlpha = clamp(4 - p, 0, 1); c.fillStyle = cols[(i + Math.floor(t * 0.6)) % 4]; pill(c, w / 2 - s / 2, y - s * 0.27, s, s * 0.54, m * 0.04);
      }
      c.globalAlpha = 1;
    },
    sliders(c, w, h, m, t, a) {
      for (let i = 0; i < 4; i++) { const y = h / 2 + (i - 1.5) * m * 0.17, k = 0.5 + 0.42 * Math.sin(t * 1.3 + i * 1.9); c.fillStyle = a; c.globalAlpha = 0.18; pill(c, w / 2 - m * 0.42, y - m * 0.02, m * 0.84, m * 0.04); c.globalAlpha = 1; pill(c, w / 2 - m * 0.42, y - m * 0.02, m * 0.84 * k, m * 0.04); dot(c, w / 2 - m * 0.42 + m * 0.84 * k, y, m * 0.052); }
    },
    spark(c, w, h, m, t, a) { c.fillStyle = a; star(c, w / 2, h / 2, m * (0.36 + 0.03 * Math.sin(t * 3)), t * 0.7); },
    sparks(c, w, h, m, t, a) {
      const s = m / 5; c.fillStyle = a;
      for (let y = 0; y < h / s; y++) for (let x = 0; x < 5 * Math.ceil(w / m); x++) star(c, (x + 0.5) * s, (y + 0.5) * s, s * (0.14 + 0.24 * (0.5 + 0.5 * Math.sin(x * 1.3 + y * 0.9 + t * 2.4))));
    },
    quarters(c, w, h, m, t, a, b, d) {
      const s = m / 4, cols = [a, b, d];
      for (let y = 0; y < Math.ceil(h / s); y++) for (let x = 0; x < Math.ceil(w / s); x++) {
        const i = x * 7 + y * 5 + x * y * 3, q = Math.floor(t * 0.8 + (i % 5) / 5), f = (t * 0.8 + (i % 5) / 5) % 1, r = (i + q + (f > 0.6 ? smoothstep((f - 0.6) / 0.4) : 0)) * TAU / 4;
        c.save(); c.translate((x + 0.5) * s, (y + 0.5) * s); c.rotate(r); c.fillStyle = cols[i % 3]; c.beginPath(); c.moveTo(-s / 2, -s / 2); c.arc(-s / 2, -s / 2, s, 0, TAU / 4); c.fill(); c.restore();
      }
    },
    stripes(c, w, h, m, t, a) {
      const s = m * 0.11; c.save(); c.translate(w / 2, h / 2); c.beginPath(); c.arc(0, 0, m * 0.36, 0, TAU); c.clip(); c.rotate(-0.6); c.fillStyle = a;
      for (let i = -6; i < 7; i++) c.fillRect(-m, i * s + (t * s * 0.9) % s, m * 2, s * 0.5); c.restore();
    },
    halftone(c, w, h, m, t, a) {
      const s = m / 16; c.fillStyle = a;
      for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) { const X = (x + 0.5) * s, y2 = (y + 0.5) * s, d = Math.hypot(X - w / 2 - Math.cos(t) * m * 0.16, y2 - h / 2 - Math.sin(t) * m * 0.16) / m; dot(c, X, y2, s * 0.52 * clamp(1.15 - d * 1.9, 0.08, 1)); }
    },
    hills(c, w, h, m, t, a, b) {
      c.fillStyle = a; dot(c, w * 0.68, h * 0.3 + Math.sin(t) * m * 0.02, m * 0.12);
      [b, a].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, h * (0.56 + i * 0.16) + Math.sin(x / m * (3.4 - i) + i * 2 + t * (0.5 + i * 0.5)) * m * 0.09); c.lineTo(w, h); c.fill(); });
    },
    sun(c, w, h, m, t, a, b) {
      c.fillStyle = a; dot(c, w / 2, h / 2, m * 0.32);
      for (let i = 0; i < 6; i++) { const k = (i + (t * 0.5) % 1) / 6; c.fillStyle = b; c.fillRect(0, h / 2 + k * m * 0.34, w, m * 0.035 * k + 1); }
    },
  };
  function smoothstep(x) { return x * x * (3 - 2 * x); }
  function draw(cv, p, t) {
    const c = cv.getContext("2d"), [fn, back, ...cols] = p.art;
    c.fillStyle = back; c.fillRect(0, 0, cv.width, cv.height);
    art[fn](c, cv.width, cv.height, Math.min(cv.width, cv.height), t + 0.6, ...cols);
  }
  function sheet(p, short) {
    const cv = document.createElement("canvas");
    cv.width = Math.round(p.shape >= 1 ? short * p.shape : short); cv.height = Math.round(p.shape >= 1 ? short : short / p.shape);
    return cv;
  }
  pieces.forEach((p) => { if (p.art) { const cv = sheet(p, 480); draw(cv, p, 0); p.image = cv.toDataURL(); } });

  // The moving version of a piece: its video, or its sample drawing playing. Returns the function that stops it.
  const playing = new Set();
  function play(p, into, short) {
    if (reduced || !(p.video || p.art)) return () => {};
    if (p.video) {
      const v = Object.assign(document.createElement("video"), { src: p.video, muted: true, loop: true, playsInline: true, autoplay: true, poster: p.image });
      into.appendChild(v);
      return () => v.remove();
    }
    const cv = sheet(p, short), run = { cv, p, t: 0 };
    draw(cv, p, 0); into.appendChild(cv); playing.add(run);
    return () => { playing.delete(run); cv.remove(); };
  }
  const still = (p) => { const i = new Image(); i.src = p.image; i.alt = ""; i.draggable = false; return i; };

  // ---------- The wall: endless in every direction ----------
  const wall = document.querySelector(".wall");
  const at = { x: 0, y: 0, tx: 0, ty: 0 }; // where the wall is, and where it is heading
  let size, layout, cells = [], bands = [], sorted = false, hold = null, coast = null, dragged = false, travelled = 0, touched = 0;

  // A tile covers whole grid columns: 3 of 12, 4 of 12 on tablets, 2 of 4 on phones
  const lines = document.querySelector(".grid").children;
  function sizes() {
    const a = lines[0].getBoundingClientRect(), gap = lines[1].getBoundingClientRect().left - a.right, col = a.width;
    const span = phone.matches ? 2 : innerWidth <= 1024 ? 4 : 3;
    return { tile: span * col + (span - 1) * gap, gap, col: col + gap, left: a.left, band: phone.matches ? 44 : 60 };
  }

  // Mix: one block of tiles that repeats. Sort: a row per kind, and every row repeats on its own.
  function plan() {
    const step = size.tile + size.gap, out = [], heads = [];
    if (!sorted) {
      const cols = Math.max(Math.ceil(Math.sqrt(pieces.length)), Math.ceil((innerWidth + step) / step));
      const rows = Math.max(Math.ceil(pieces.length / (cols - 1)), Math.ceil((innerHeight + step) / step));
      for (let r = 0, n = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (c === (r * 2 + 3) % cols) continue; // one empty place in every row lets the grid show through
        out.push({ p: n++ % pieces.length, x: c * step, y: r * step, loop: cols * step });
      }
      return { cells: out, heads, loop: rows * step, step };
    }
    const tall = step + size.band, groups = kinds.map(([k]) => pieces.flatMap((p, i) => p.kind === k ? [i] : [])), used = kinds.map((k, i) => i).filter((i) => groups[i].length);
    const n = used.length * Math.ceil((innerHeight + tall) / (used.length * tall));
    for (let r = 0; r < n; r++) {
      const k = used[r % used.length], g = groups[k], len = g.length * Math.ceil((innerWidth + step) / (g.length * step));
      heads.push({ k, count: g.length, y: r * tall });
      for (let i = 0; i < len; i++) out.push({ p: g[i % g.length], x: i * step, y: r * tall + size.band, loop: len * step });
    }
    return { cells: out, heads, loop: n * tall, step: tall };
  }

  function build() {
    size = sizes(); layout = plan(); wall.textContent = "";
    wall.style.setProperty("--tile", size.tile + "px");
    const seen = new Set();
    cells = layout.cells.map((c) => {
      const p = pieces[c.p], el = document.createElement("button"), pic = document.createElement("span");
      el.type = "button"; el.className = "work"; pic.className = "pic";
      el.setAttribute("aria-label", p.by ? `${p.title} by ${p.by}` : p.title);
      if (seen.has(c.p)) { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); }
      seen.add(c.p);
      pic.appendChild(still(p)); el.appendChild(pic); wall.appendChild(el);
      const cell = { ...c, el, pic, stop: null };
      el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !hold && !cell.stop) cell.stop = play(p, pic, 360); });
      el.addEventListener("pointerleave", () => { if (cell.stop) { cell.stop(); cell.stop = null; } });
      el.addEventListener("click", (e) => { if (e.detail === 0 || !dragged) open(cell); });
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) reveal(el); });
      return cell;
    });
    bands = layout.heads.map((h, i) => {
      const el = document.createElement("div");
      el.className = "kind"; el.innerHTML = `<span class="t">${kinds[h.k][1]}</span><span class="n t">${String(h.count).padStart(2, "0")}</span>`;
      if (i >= kinds.length) el.setAttribute("aria-hidden", "true");
      wall.appendChild(el);
      return { ...h, el };
    });
  }

  function home() {
    coast = hold = null;
    at.x = at.tx = size.left;
    at.y = at.ty = sorted ? (phone.matches ? 112 : 195) : (innerHeight - size.tile) / 2;
  }

  function place() {
    const s = size.tile, drift = reduced ? 0 : s * 0.04, step = s + size.gap;
    for (const c of cells) {
      const x = mod(c.x + at.x + step, c.loop) - step, y = mod(c.y + at.y + layout.step, layout.loop) - layout.step;
      const seen = x > -s && x < innerWidth && y > -s && y < innerHeight;
      if (seen !== c.seen) { c.seen = seen; c.el.style.visibility = seen ? "" : "hidden"; }
      if (!seen) continue;
      c.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      const px = clamp((x + s / 2) / innerWidth * 2 - 1, -1, 1), py = clamp((y + s / 2) / innerHeight * 2 - 1, -1, 1);
      c.pic.style.transform = `translate3d(${(-px * drift).toFixed(1)}px,${(-py * drift).toFixed(1)}px,0)`;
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
    cells.filter((c) => c.seen).map((c) => [c.el, far(c.el)]).sort((a, b) => a[1] - b[1]).forEach(([el], i) =>
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 80 + i * 30, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    bands.forEach((b) => b.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 200, fill: "backwards" }));
  }

  function wallTick(dt, now) {
    const x0 = at.x, y0 = at.y;
    if (coast) { // after a flick: 0.9s, slowing down
      const k = 1 - Math.pow(1 - clamp((now - coast.t0) / 900, 0, 1), 3), dx = coast.dx * (k - coast.k), dy = coast.dy * (k - coast.k);
      at.x += dx; at.tx += dx; at.y += dy; at.ty += dy; coast.k = k;
      if (k >= 1) coast = null;
    }
    if (!hold && !coast && !shown && now - touched > 140) at.tx = size.left + Math.round((at.tx - size.left) / size.col) * size.col; // come to rest on a column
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
    const s = Math.max(r.width / w, r.height / h) * 1.08; // the tile's crop of the picture
    const x = r.x + r.width / 2 - (media.offsetLeft + w / 2), y = r.y + r.height / 2 - (media.offsetTop + h / 2);
    return [
      { transform: `translate(${x}px,${y}px) scale(${s})`, clipPath: `inset(${(h - r.height / s) / 2}px ${(w - r.width / s) / 2}px round ${20 / s}px)` },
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
    who.textContent = p.by || "@username"; // the samples have no creator yet
    if (p.link) { who.href = p.link; who.target = "_blank"; who.rel = "noopener"; }
    view.querySelector("h2").replaceChildren(who);
    view.querySelector(".view-kind").textContent = kinds.find(([k]) => k === p.kind)[1];
    view.hidden = false; fitView(p);
    shown = { cell, stop: play(p, media, 900) };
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
    for (const r of playing) draw(r.cv, r.p, r.t += dt);
    requestAnimationFrame(frame);
  });
})();
