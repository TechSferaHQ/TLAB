(() => {
  const { body, logo, reduced, phone, clamp, mod, goo, wm, wordmarkTick, cursorTick, split } = window.TLAB; // shared.js
  const stage = document.querySelector(".stage");
  const stack = document.querySelector(".stack");
  const touch = matchMedia("(hover: none)");

  // ---------- Products (edit this list to add more) ----------
  // links: where the app runs, in the order the pop-up shows them (ios, mac, windows, web). Paste the store or download link
  // between the quotes and the button becomes a download; an empty one says "Launching soon".
  // "#" means: released, but the link is still missing. TODO before going live: put the real Mac download link of Stashbar there. Remove a platform the app is not on.
  // icon: a drawing on a see-through background, shown on iconColor. Without one the pop-up shows the first letter.
  const products = [
    { name: "Stashbar", color: "#E4F222", logo: "stashbar.svg", logoSmall: "stashbar-small.svg", icon: "stashbar-icon.svg", iconColor: "#141414", links: { mac: "#", ios: "" } },
    // soon: an empty white glass card without a pop-up; the name only shows in the List view. When it is released, remove soon and add color, icon and links.
    { name: "Product 1", soon: true },
    { name: "Product 2", soon: true },
    { name: "Product 3", soon: true },
  ];
  const tone = (p) => (parseInt(p.color.slice(1, 3), 16) < 150 ? "#fafafa" : "#141414"); // text colour that reads on the card
  const listOrder = [1, 0, 2, 3]; // order of the names in the List view
  const listReady = products.filter((p) => !p.soon).length >= 3; // List opens by itself once 3 products are released; until then it says "Coming soon"

  // ---------- Helpers ----------
  const lerp = (a, b, t) => a + (b - a) * t;
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t;
    const Y = (t) => ((ay * t + by) * t + cy) * t;
    const dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = X(t) - x, d = dX(t);
        if (Math.abs(e) < 1e-7 || Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      if (!(t >= 0 && t <= 1) || Math.abs(X(t) - x) > 1e-5) {
        let lo = 0, hi = 1; t = x;
        for (let i = 0; i < 40; i++) { X(t) < x ? (lo = t) : (hi = t); t = (lo + hi) / 2; }
      }
      return Y(t);
    };
  }

  // ---------- Motion constants (same as the reference) ----------
  const ease = bezier(0.3, 0, 0, 1);
  const GONE = 0.873; // a leaving card is off-screen at this progress
  const goneAt = (() => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; ease(m) < GONE ? (a = m) : (b = m); } return a; })();
  const T = { stagger: 0.05, settle: 1.1, leaveT0: 0.25, leaveDur: 1, enterT0: 0.25, enterEnd: 1.26 };
  T.total = Math.max(T.leaveT0 + T.leaveDur, T.enterEnd, T.settle);
  void goneAt;

  // Card is 559 × 300 (Figma frames 9/10), the same height the reference offsets are built for.
  const CARD_H = 300;
  const KH = CARD_H / 300;
  // Slot tops: the reference spacing, compressed so the deepest card stays at y 142 (clear of the logo)
  // while the full-size front card sits where Figma puts it (512–812 on a 1024-tall screen).
  // On phones fit() spreads the slots further apart so the stack fills the tall screen, as on the reference.
  const SPREAD = [1, 0.62, 0.28, 0];
  const Q = SPREAD.map((v) => v * 370); // top of each slot
  const SC = [1, 0.88, 0.76, 0.64]; // scale of each slot
  const SLOTS = Q.length; // 4 visible, one for each product
  const LAST = SLOTS - 1;

  const slotPose = (e) => {
    if (e <= 0) return { y: Q[0], s: 1, o: 1 };
    const i = Math.min(Math.floor(e), SLOTS - 2), t = e - i;
    return { y: lerp(Q[i], Q[i + 1], t), s: lerp(SC[i], SC[i + 1], t), o: 1 };
  };
  const hiddenPose = (e) => ({ y: Q[Math.max(0, e - 3)], s: 0.85 * SC[e] });
  const enterPose = (e, t) => { const h = hiddenPose(e); return { y: lerp(h.y, Q[e], t), s: lerp(h.s, SC[e], t), o: 1 }; };

  // ---------- Build the deck (repeat products so the loop has more cards than the screen shows) ----------
  const copies = Math.max(1, Math.ceil((SLOTS + 1) / products.length));
  const N = products.length * copies;
  const cards = [];
  for (let j = 0; j < N; j++) {
    const p = products[j % products.length];
    const el = document.createElement("div");
    el.className = p.soon ? "card quiet" : "card"; // quiet: the mouse follower shows no name
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", p.name);
    if (j >= products.length) el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="lift${p.soon ? " glass" : ""}"${p.soon ? "" : ` style="background:${p.color}"`}>${p.logo ? `<img class="logo-img" src="${p.logo}" alt="${p.name}" draggable="false">` : ""}</div>`;
    el.addEventListener("click", () => {
      if (!dealt || el._v == null || el._v < 0) return;
      userInput();
      if (el._v < 0.5 && p.soon) { want += 1; return; } // nothing to open yet: on to the next card
      if (el._v < 0.5) { pop.open(j % products.length, el.firstChild); return; } // the front card opens; a card behind comes forward
      want += Math.round(el._v);
    });
    stack.appendChild(el);
    cards.push(el);
  }

  // ---------- Step engine ----------
  let S = 0, want = 0, steps = [], rate = 1, leaveDy = 400;
  let auto = false, autoNext = 0, dealt = false;

  const step = (st, t0, t1) => ease(clamp((st.tau - t0) / (t1 - t0), 0, 1));
  const startedNet = () => S - steps.reduce((a, st) => a + (st.rewind ? st.dir : 0), 0);
  const pushStep = (dir) => { steps.push({ dir, tau: reduced ? T.total : 0 }); S += dir; };
  const queueStep = (dir) => { want += dir; };
  function userInput() { auto = false; }

  function stepTick(dt) {
    let n = want - startedNet();
    if (n && !steps.some((st) => st.rewind)) {
      const e = Math.sign(n), r = steps[steps.length - 1];
      if (r && r.dir === -e && r.tau < 0.6 * T.settle) r.rewind = true;
      else if (!r || r.tau >= 0.18 || r.dir !== e) pushStep(e);
    }
    n = want - startedNet();
    const goal = Math.min(4, 1 + 0.6 * Math.abs(n));
    rate += (goal - rate) * (1 - Math.exp(-dt * 8));
    for (const st of steps) st.tau += (st.rewind ? -1 : 1) * dt * rate;
    for (let i = steps.length - 1; i >= 0; i--) {
      if (steps[i].rewind && steps[i].tau <= 0) { S -= steps[i].dir; steps.splice(i, 1); }
    }
    while (steps.length && !steps[0].rewind && steps[0].tau >= T.total) steps.shift();
    while (steps.length > 6) { const e = steps.shift(); if (e.rewind) S -= e.dir; }
  }

  // Pose of card c given the active steps (port of the reference's layout).
  function poseOf(c, base) {
    let f = mod(c - base, N), p = f, m = null;
    for (let si = 0; si < steps.length; si++) {
      const st = steps[si];
      if (m && m.kind === "leave") m.later = m.later || f <= LAST + 1;
      if (st.dir > 0) {
        if (f === 0) {
          m = { kind: "leave", si, res: Math.max(0, p), g: step(st, T.leaveT0, T.leaveT0 + T.leaveDur), later: false };
          f = N - 1; p = f;
          continue;
        }
        if (f <= LAST) p -= step(st, (LAST - f) * T.stagger, T.settle);
        else if (f === LAST + 1) p -= step(st, T.enterT0, T.enterEnd);
        else p -= step(st, 0, T.settle);
        f--;
      } else {
        if (f === N - 1) {
          m = { kind: "return", si, g: 1 - step(st, 0, T.settle) };
          f = 0; p = 0;
          continue;
        }
        p += f < LAST ? step(st, (f + 1) * T.stagger, T.settle) : step(st, (LAST + 1) * T.stagger, T.settle);
        f++;
      }
    }
    const at = (e) =>
      e <= LAST ? { pose: slotPose(e), z: 30 - Math.round(Math.max(0, e) * 4), v: e }
      : e < LAST + 1 ? { pose: enterPose(LAST, LAST + 1 - e), z: 30 - Math.round(e * 4), v: e }
      : { pose: { ...hiddenPose(LAST), o: 0 }, z: 0, v: e };
    const zOf = () => (m.kind === "return" ? Math.min(58, 41 + m.si) : Math.max(31, 40 - m.si));
    const fly = (r, g) => ({
      pose: { y: r.pose.y + g * leaveDy, s: r.pose.s * (1 + 0.5 * g), o: g >= 0.999 ? 0 : 1 },
      z: g > 0 ? zOf() : r.z,
      v: g > 0 ? -g : r.v,
    });
    if (m && m.kind === "leave" && (m.g < GONE || (!m.later && m.g < 1))) return fly(at(m.res), m.g);
    if (m && m.kind === "return") return fly(at(p), m.g);
    return at(p);
  }

  const put = (el, k, v) => { const key = "_w_" + k; if (el[key] !== v) { el[key] = v; el.style[k] = v; } };

  function render(base) {
    for (let c = 0; c < N; c++) {
      const el = cards[c];
      const { pose, z, v } = poseOf(c, base);
      put(el, "transform", `translate3d(0,${pose.y.toFixed(2)}px,0) scale(${pose.s.toFixed(4)})`);
      put(el, "opacity", String(pose.o));
      put(el, "zIndex", String(z));
      put(el, "pointerEvents", pose.o > 0.5 && v >= 0 ? "auto" : "none");
      el._v = v;
    }
  }

  // ---------- The front card leans towards the mouse, its logo floats a little above it; pressing pushes it in ----------
  const tilt = (() => {
    if (reduced) return () => {};
    const st = cards.map(() => ({ x: 0, y: 0, s: 0, vx: 0, vy: 0, vs: 0, still: true }));
    let mouse = null, down = null;
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { mouse = null; });
    stack.addEventListener("pointerdown", (e) => { down = e.target.closest(".card"); });
    ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => { down = null; }));
    return (dt) => {
      cards.forEach((el, c) => {
        const m = st[c];
        let x = 0, y = 0;
        if (mouse && !pop.on && !list.on && el._v >= 0 && el._v < 0.5) {
          const r = el.getBoundingClientRect(), nx = (mouse.x - r.left) / r.width * 2 - 1, ny = (mouse.y - r.top) / r.height * 2 - 1;
          if (Math.abs(nx) <= 1 && Math.abs(ny) <= 1) { x = nx; y = ny; }
        }
        const s = down === el && !pop.on ? 1 : 0;
        if (!x && !y && !s && m.still) return;
        for (const [k, goal] of [["x", x], ["y", y], ["s", s]]) { // a soft spring
          m["v" + k] += ((goal - m[k]) * 170 - m["v" + k] * 17) * dt;
          m[k] += m["v" + k] * dt;
        }
        m.still = !x && !y && !s && ["x", "y", "s", "vx", "vy", "vs"].every((k) => Math.abs(m[k]) < 0.002);
        const lift = el.firstChild, img = lift.querySelector("img");
        lift.style.transform = m.still ? "" : `perspective(1100px) rotateX(${(-m.y * 7).toFixed(3)}deg) rotateY(${(m.x * 7).toFixed(3)}deg) scale(${(1 - m.s * 0.03).toFixed(4)})`;
        if (img) img.style.transform = m.still ? "" : `translate(${(m.x * 9).toFixed(2)}px, ${(m.y * 7).toFixed(2)}px)`;
      });
    };
  })();

  // ---------- List view (motion from the reference: looping list, 0.5s glide per scroll, 97% while moving) ----------
  const list = (() => {
    const box = document.querySelector(".names"), zoom = box.querySelector(".names-zoom"), track = box.querySelector(".names-track");
    const preview = document.querySelector(".preview");
    const n = listOrder.length, GLIDE = 0.5, COPIES = 6;
    let on = false, u = 1, pitch = 161, offset = 0;
    let y = 0, from = 0, to = 0, t = GLIDE, dur = GLIDE; // scroll position and the running glide
    let centred = false, boxH = 0; // touch: the name in the middle is the selected one
    let scale = 1, hovered = null, active = 0, cardY = null, mouse = null, dirty = false;

    const names = [];
    for (let i = 0; i < n * COPIES; i++) {
      const el = document.createElement("div"), p = listOrder[i % n];
      el.className = products[p].soon ? "name soon-name quiet" : "name";
      el._p = p;
      el.innerHTML = `<span>${products[p].name}</span>`;
      if (i < n) { el.tabIndex = 0; if (!products[p].soon) el.setAttribute("role", "button"); } else el.setAttribute("aria-hidden", "true");
      el.addEventListener("focus", () => { if (el.matches(":focus-visible")) { glide(y + mod(i * pitch - y, n * pitch)); hover(el); } });
      el.addEventListener("blur", () => { if (!centred) hover(null); });
      el.addEventListener("click", () => pick(el));
      track.appendChild(el);
      names.push(el);
    }
    const previews = products.map((p) => {
      const el = document.createElement("div");
      el.className = p.soon ? "preview-card glass" : "preview-card";
      if (!p.soon) el.style.background = p.color;
      el.innerHTML = p.logo ? `<img src="${p.logoSmall || p.logo}" alt="">` : "";
      preview.appendChild(el);
      return el;
    });

    // A name opens its pop-up. On small screens a name that is not in the middle first moves there.
    function pick(el) {
      if (products[el._p].soon && (!centred || el === hovered)) return;
      if (!centred || el === hovered) { const c = previews[el._p]; pop.open(el._p, c.classList.contains("on") && c.offsetParent !== null && c.offsetWidth ? c : null); return; }
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      glide(y + r.top + r.height / 2 - b.top - boxH / 2);
    }
    // The last name you pointed at stays dark; its card only shows while you are on it.
    function hover(el) {
      if (el === hovered) return;
      if (!hovered) cardY = null; // appear in place instead of sliding in from the last spot
      hovered = el;
      if (el) active = el._p;
      paint();
    }
    function paint() {
      names.forEach((e) => e.classList.toggle("on", centred ? e === hovered : e._p === active));
      previews.forEach((e, i) => e.classList.toggle("on", !!hovered && i === hovered._p && !products[i].soon));
    }
    function glide(target, secs = GLIDE) { from = y; to = target; dur = secs; t = reduced ? dur : 0; if (reduced) y = to; dirty = true; }

    function layout() {
      centred = touch.matches || innerWidth <= 1024;
      boxH = box.clientHeight;
      // without the preview card the names use the full width
      u = innerWidth <= 1024 || phone.matches ? Math.min(innerWidth * 0.164, innerHeight * 0.16, 92) / 100 : Math.min(innerWidth / 1440, 1);
      const cycles = y / pitch;
      pitch = 161 * u;
      y = to = cycles * pitch; t = dur;
      offset = centred ? boxH / 2 - 1.5 * pitch : 87 - (pitch - 71 * u) / 2; // Stashbar in the middle, or Figma: first caps 87px into the box (y 235)
      document.documentElement.style.setProperty("--u", u.toFixed(4));
      cardY = null; dirty = true;
      if (!on) hovered = null;
      paint();
    }

    function tick(dt) {
      if (!on) return;
      const moving = t < dur;
      if (moving) { t = Math.min(dur, t + dt); y = to + (from - to) * Math.pow(1 - t / dur, 4); dirty = true; }
      const goal = moving && !reduced && !touch.matches ? 0.97 : 1; // no shrink on touch, as on the reference
      if (scale !== goal) {
        scale += (goal - scale) * (1 - Math.exp(-dt * (moving ? 25 : 8)));
        if (Math.abs(scale - goal) < 0.0002) scale = goal;
        zoom.style.transform = scale === 1 ? "none" : `scale(${scale.toFixed(4)})`;
        dirty = true;
      }
      if (dirty) {
        // the first copy sits at its natural place when y is 0; one is always kept above it
        const cycle = n * pitch, m = mod(y, cycle);
        track.style.transform = `translate3d(0,${(offset - m).toFixed(2)}px,0)`;
        for (let i = 0; i < n; i++) put(names[names.length - n + i], "transform", `translate3d(0,${(-COPIES * cycle).toFixed(2)}px,0)`);
        if (centred) hover(names[Math.round((boxH / 2 - offset + m) / pitch - 0.5)]);
        else if (mouse) { const hit = document.elementFromPoint(mouse.x, mouse.y); hover(hit && hit.closest(".name")); }
        dirty = false;
      }
      if (hovered) {
        const r = hovered.getBoundingClientRect();
        const goalY = clamp(r.top + r.height / 2 + 0.5 * u - 100 * u, 111, Math.max(111, innerHeight - 30 - 200 * u));
        cardY = cardY == null || reduced ? goalY : cardY + (goalY - cardY) * (1 - Math.exp(-dt * 12));
        preview.style.transform = `translate3d(0,${cardY.toFixed(2)}px,0) scale(${u.toFixed(4)})`;
      }
    }

    addEventListener("pointermove", (e) => { if (on && e.pointerType !== "touch") { mouse = { x: e.clientX, y: e.clientY }; dirty = true; } });
    document.documentElement.addEventListener("pointerleave", () => { mouse = null; if (!centred) hover(null); });

    // Touch: the list follows the finger, then coasts to a stop. Tapping a name brings it to the middle.
    let finger = null; // { y, vel, time, moved }
    box.addEventListener("touchstart", (e) => {
      mouse = null; to = y; t = dur; // a touch stops the glide
      finger = { y: e.touches[0].clientY, vel: 0, time: e.timeStamp, moved: 0 };
    }, { passive: true });
    box.addEventListener("touchmove", (e) => {
      if (!finger) return;
      e.preventDefault();
      const c = e.touches[0].clientY, d = finger.y - c, ms = Math.max(1, e.timeStamp - finger.time);
      finger.vel += (d / ms - finger.vel) * 0.5;
      finger.moved += Math.abs(d); finger.y = c; finger.time = e.timeStamp;
      y = to = y + d; t = dur; dirty = true;
    }, { passive: false });
    box.addEventListener("touchend", (e) => {
      if (!finger) return;
      const f = finger; finger = null;
      if (f.moved < 8) {
        const el = e.target.closest(".name");
        if (el) { e.preventDefault(); pick(el); } // no second click after the tap
      } else if (e.timeStamp - f.time < 80) glide(y + clamp(f.vel, -4, 4) * 250, 1); // starts at the finger's speed
    });
    box.addEventListener("touchcancel", () => { finger = null; });

    function show(v) {
      on = v;
      box.setAttribute("aria-hidden", String(!v));
      hover(null); mouse = null; dirty = true;
      if (v && !reduced) {
        tick(0);
        const vis = names.map((el) => [el, el.getBoundingClientRect().top]).filter(([, top]) => top > 0 && top < innerHeight).sort((a, b) => a[1] - b[1]);
        vis.forEach(([el], i) => el.firstChild.animate(
          [{ transform: "translate3d(0,48px,0)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 700, delay: i * 45, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
      }
    }
    addEventListener("resize", layout);
    layout(); paint();
    return { get on() { return on; }, get pos() { return y / pitch; }, get pitch() { return pitch; }, tick, show, by: (d) => glide(to + d) };
  })();

  // ---------- Frame loop ----------
  let last = performance.now();
  let introGoo = null; // { t0, ms, fn } while the intro drives the goo
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (auto && now >= autoNext) { autoNext = now + 1500; want += 1; }
    stepTick(dt);
    list.tick(dt);
    cursorTick(dt, now);
    const base = S - steps.reduce((a, st) => a + st.dir, 0);
    const p = base + steps.reduce((a, st) => a + st.dir * step(st, 0, T.settle), 0);
    if (introGoo) {
      const x = clamp((now - introGoo.t0) / introGoo.ms, 0, 1);
      goo(introGoo.fn(x), false, logo);
      if (x >= 1) introGoo = null;
      wm.pPrev = p;
    } else {
      const pos = list.on ? list.pos : p;
      if (wm.list !== list.on) { wm.list = list.on; wm.pPrev = pos; } // switching views is not a scroll
      wordmarkTick(dt, pos);
    }
    if (dealt) { render(base); tilt(dt); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- Input (same thresholds as the reference) ----------
  let acc = 0, lastWheel = 0, fired = 0, wheelDir = 0;
  addEventListener("wheel", (e) => {
    e.preventDefault();
    if (!dealt || pop.on) return;
    userInput();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    const s = -e.deltaY * unit;
    const now = performance.now();
    if (!s) return;
    if (list.on) { list.by(-s * 0.85); return; }
    if (e.deltaMode === 1 || (Math.abs(e.deltaY) >= 100 && (e.deltaY % 100 === 0 || e.deltaY % 120 === 0))) {
      lastWheel = now;
      queueStep(Math.sign(s)); // a mouse wheel notch is one card
    } else {
      if (now - lastWheel > 160 || Math.sign(s) !== wheelDir) { acc = 0; fired = 0; wheelDir = Math.sign(s); }
      lastWheel = now;
      acc += Math.abs(s);
      while (acc >= 30 + fired * 200) { fired++; queueStep(wheelDir); }
    }
  }, { passive: false });

  addEventListener("keydown", (e) => {
    if (!dealt || pop.on) return;
    if (e.key === "Enter" && e.target === stack) { e.preventDefault(); userInput(); const c = cards[mod(want, N)]; if (products[mod(want, N) % products.length].soon) return; pop.open(mod(want, N) % products.length, c._v >= 0 && c._v < 0.5 ? c.firstChild : null); return; }
    if (e.key === "Enter" && list.on && e.target.closest(".name")) { e.preventDefault(); const p = e.target.closest(".name")._p; if (!products[p].soon) pop.open(p, null); return; }
    if (e.key === " " && e.target instanceof Element && e.target.closest("button")) return;
    if (list.on) {
      const d = e.key === "ArrowDown" || e.key === " " ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (d) { e.preventDefault(); list.by(d * list.pitch); }
      return;
    }
    if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); userInput(); queueStep(1); }
    if (e.key === "ArrowUp") { e.preventDefault(); userInput(); queueStep(-1); }
  });

  // Touch: drag down sends the front card away, drag up brings one back.
  let touchY = null;
  stage.addEventListener("touchstart", (e) => { if (dealt) { userInput(); touchY = e.touches[0].clientY; } }, { passive: true });
  stage.addEventListener("touchmove", (e) => {
    if (touchY == null) return;
    e.preventDefault();
    const dy = e.touches[0].clientY - touchY;
    if (Math.abs(dy) >= 70) { queueStep(Math.sign(dy)); touchY += Math.sign(dy) * 70; }
  }, { passive: false });
  stage.addEventListener("touchend", () => { touchY = null; });

  // ---------- Fit: front card sits where Figma puts it (bottom at 812 of 1024) ----------
  function fit() {
    let u, top, depth = 370; // depth: how far the back card sits above the front one
    if (phone.matches) {
      const room = document.querySelector(".toggle").offsetTop - 20 - 100; // from under the logo to above the bottom bar
      u = Math.min((innerWidth - 32) / 559, room / (370 + CARD_H), 1);
      depth = Math.min(620, room / u - CARD_H);
      top = 100 + (room - (depth + CARD_H) * u) / 2;
    } else {
      const frontBottom = Math.min(innerHeight * (812 / 1024), innerHeight - 100);
      u = Math.min(1, (frontBottom - 96) / (depth + CARD_H), (innerWidth - 32) / 559);
      top = frontBottom - (depth + CARD_H) * u;
    }
    SPREAD.forEach((v, i) => { Q[i] = v * depth; });
    stack.style.top = `${top.toFixed(1)}px`;
    stack.style.transform = `scale(${u.toFixed(4)})`;
    leaveDy = Math.max(299.75 * KH * 1.2, ((innerHeight + 4 - top) / u - Q[0]) / GONE);
  }
  addEventListener("resize", fit);
  fit();

  // ---------- Product pop-up: the card grows into the big tile, the other tiles follow; the Card/List toggle shrinks into the close button ----------
  const pop = (() => {
    const box = document.querySelector(".pop"), hero = box.querySelector(".pop-hero"), skin = box.querySelector(".pop-skin"), icon = box.querySelector(".pop-icon");
    const name = box.querySelector("h2"), go = box.querySelector(".pop-go"), close = box.querySelector(".pop-close");
    const rest = [".header", ".stage", ".names", ".toggle"].map((s) => document.querySelector(s));
    const PLACE = { ios: ["iPhone", "Available in App Store"], mac: ["Mac", "Available in App Store"], windows: ["Windows", "Download"], web: ["Web", "Open in browser"] };
    const GROW = { duration: 700, easing: "cubic-bezier(.32,.72,0,1)", fill: "both" };
    const OUT = '<svg width="14" height="14"><use href="#i-out"/></svg>';
    let now = null, card = null, from = null, busy = false;

    // Where the clicked card is, seen from the big tile. Without a card the tile grows out of its own middle.
    function start() {
      const b = hero.getBoundingClientRect(), r = card ? card.getBoundingClientRect() : { left: b.left + b.width * 0.06, top: b.top + b.height * 0.06, width: b.width * 0.88, height: b.height * 0.88 };
      return { left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px`, opacity: card ? 1 : 0 };
    }
    const full = () => ({ left: "0px", top: "0px", width: `${hero.offsetWidth}px`, height: `${hero.offsetHeight}px`, opacity: 1 });

    // One tile per platform: a link, or "Launching soon"
    function tile(k, i) {
      const href = now.links[k], el = document.createElement(href ? "a" : "p");
      el.className = href ? "go in" : "go soon in";
      el.style.setProperty("--i", i);
      if (href) { el.href = href; el.target = "_blank"; el.rel = "noopener"; }
      if (href === "#") el.addEventListener("click", (e) => e.preventDefault());
      el.innerHTML = `<svg class="go-on" aria-hidden="true"><use href="#i-${k}"/></svg><span class="go-t"><b>${PLACE[k][0]}</b> <span>${href ? PLACE[k][1] : "Launching soon"}</span></span><span class="out" aria-hidden="true">${href ? OUT + OUT : "<i></i>"}</span>`;
      return el;
    }

    function open(i, el) {
      if (now) return;
      const p = now = products[i];
      card = el; from = document.activeElement;
      skin.style.background = p.color;
      icon.style.background = p.iconColor || p.color;
      icon.innerHTML = p.icon ? `<img src="${p.icon}" alt="">` : `<b style="color:${tone(p)}">${p.name[0]}</b>`;
      name.textContent = p.name;
      name.style.setProperty("--len", p.name.length);
      if (!reduced) split(name); // its letters come into focus one by one
      go.replaceChildren(...Object.keys(p.links).map(tile));
      const s = start();
      box.classList.add("open"); box.setAttribute("aria-hidden", "false"); body.classList.add("pop-open");
      if (card) card.style.visibility = "hidden";
      rest.forEach((e) => { e.inert = true; });
      skin.innerHTML = card ? card.innerHTML : "";
      if (!reduced && card) skin.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "both" });
      if (!reduced) skin.animate([s, full()], GROW).finished.then((a) => a.cancel(), () => {});
      close.focus({ preventScroll: true });
    }

    async function shut() {
      if (!now || busy) return;
      busy = true;
      box.classList.remove("open"); body.classList.remove("pop-open");
      if (!reduced) {
        skin.getAnimations().forEach((a) => a.cancel());
        if (card) skin.firstChild.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 480, fill: "both" });
        await skin.animate([full(), start()], { ...GROW, duration: 480 }).finished.catch(() => {});
      }
      if (card) card.style.visibility = "";
      box.setAttribute("aria-hidden", "true");
      skin.getAnimations().forEach((a) => a.cancel());
      rest.forEach((e) => { e.inert = false; });
      now = card = null; busy = false;
      if (from && from !== body) from.focus({ preventScroll: true });
    }

    close.addEventListener("click", shut);
    box.addEventListener("click", (e) => { if (e.target === box) shut(); });
    addEventListener("keydown", (e) => {
      if (!now) return;
      if (e.key === "Escape") { shut(); return; }
      if (e.key !== "Tab") return;
      const f = [...box.querySelectorAll("a, button")].filter((b) => b.offsetParent), i = f.indexOf(document.activeElement); // Tab stays inside the pop-up
      e.preventDefault(); f[mod(i + (e.shiftKey ? -1 : 1), f.length)].focus();
    });
    return { get on() { return !!now; }, open };
  })();

  // ---------- Intro: wordmark melts in → TLAB → moves to the top → cards deal in ----------
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const outCubic = (x) => 1 - Math.pow(1 - x, 3);

  function dealIn() {
    if (dealt) return;
    dealt = true;
    render(S);
    dealCards();
    auto = !reduced;
    autoNext = performance.now() + 1500;
  }

  function dealCards() {
    if (!reduced) {
      for (let t = 0; t < SLOTS; t++) {
        cards[mod(S + t, N)].querySelector(".lift").animate(
          [
            { transform: "translate3d(0,60px,0) scale(.97)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 900, delay: (SLOTS - 1 - t) * 60, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
        );
      }
    }
  }

  // ---------- CARD / LIST ----------
  const opts = [...document.querySelectorAll(".toggle .opt")];
  const listOpt = opts.find((o) => o.dataset.view === "list");
  let soonTimer;
  if (!listReady) {
    listOpt.classList.add("later");
    listOpt.setAttribute("aria-disabled", "true");
    listOpt.setAttribute("aria-label", "List, coming soon");
    listOpt.insertAdjacentHTML("beforeend", '<span class="later-word" aria-hidden="true">Coming Soon</span>');
  }
  opts.forEach((o) => o.addEventListener("click", () => {
    const v = o.dataset.view === "list";
    if (v && !listReady) { // the mouse label says "Coming soon" for a moment
      listOpt.classList.add("say");
      // the white side starts towards List, then springs back: not yet
      if (!reduced) listOpt.parentNode.animate([{ transform: "none" }, { transform: "translateX(20px)", offset: 0.28 }, { transform: "translateX(-3px)", offset: 0.6 }, { transform: "translateX(1px)", offset: 0.8 }, { transform: "none" }], { duration: 560, easing: "ease-out", pseudoElement: "::before" });
      clearTimeout(soonTimer);
      soonTimer = setTimeout(() => listOpt.classList.remove("say"), 1800);
      return;
    }
    if (v === list.on) return;
    opts.forEach((b) => b.setAttribute("aria-pressed", String(b === o)));
    userInput();
    body.classList.toggle("list-on", v);
    list.show(v);
    if (!v) dealCards();
  }));

  let skipped = false;
  function finish() {
    skipped = true;
    body.classList.add("settled");
    introGoo = null;
    body.classList.add("revealed", "collapsed", "ready");
    logo.style.transition = "transform 0.9s var(--ease-in-out)";
    logo.style.transform = "none";
    dealIn();
  }

  // Move the intro's T and LAB onto the centres of the Figma TLAB's T and LAB.
  function alignCollapse() {
    const tb = logo.querySelector(".wm-intro .wm-t").getBBox();
    const lb = logo.querySelector(".wm-intro .wm-lab").getBBox();
    const left = 74.67; // Figma TLAB starts here inside the 280px logo box
    const tCenter = left + 29.7 / 2, labCenter = left + 24 + 106.7 / 2;
    logo.style.setProperty("--tx-t", `${(tCenter - (tb.x + tb.width / 2)).toFixed(2)}px`);
    logo.style.setProperty("--tx-lab", `${(labCenter - (lb.x + lb.width / 2)).toFixed(2)}px`);
  }

  async function intro() {
    const back = sessionStorage.getItem("tlab-skip-intro"); // coming from another page of the site: no long intro
    sessionStorage.removeItem("tlab-skip-intro");
    if (reduced || back) { logo.style.transform = "none"; finish(); return; }
    const r = logo.getBoundingClientRect();
    logo.style.transform = `translateY(${innerHeight / 2 - (r.top + r.height / 2)}px)`; // Figma frame 1: 280 × 40, centred
    introGoo = { t0: performance.now(), ms: 99999, fn: () => 1.4 };
    await wait(250);
    if (skipped) return;
    body.classList.add("revealed");
    introGoo = { t0: performance.now(), ms: 1100, fn: (x) => 1.4 * (1 - outCubic(x)) };
    await wait(1300);
    if (skipped) return;
    alignCollapse();
    body.classList.add("collapsed");
    setTimeout(() => body.classList.add("settled"), 420); // swap at the peak of the melt
    introGoo = { t0: performance.now(), ms: 900, fn: (x) => Math.sin(Math.PI * x) };
    await wait(950);
    if (skipped) return;
    // Rise to the top: a pure transform animation (runs on the compositor), no filter while moving.
    introGoo = null;
    goo(0);
    const from = logo.style.transform;
    logo.style.transform = "none";
    logo.animate([{ transform: from }, { transform: "none" }], {
      duration: 1100, easing: "cubic-bezier(.65,0,.35,1)",
    });
    await wait(950); // start everything else once the logo has (all but) landed
    if (skipped) return;
    skipped = true;
    body.classList.add("ready");
    dealIn();
  }

  const skip = () => { if (!skipped) finish(); };
  addEventListener("keydown", skip, { once: true });
  addEventListener("pointerdown", skip, { once: true });
  addEventListener("wheel", skip, { once: true });

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(intro);
})();
