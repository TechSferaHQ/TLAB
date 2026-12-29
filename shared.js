// Used by every page: logo blur, mouse follower, nav and phone menu.
window.TLAB = (() => {
  const body = document.body;
  const logo = document.querySelector(".logo");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(max-width: 760px), (max-height: 500px)"); // same query as in styles.css
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mod = (a, n) => ((a % n) + n) % n;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ---------- Logo goo (blurs and melts with scroll speed and when the pointer is near) ----------
  const fx = (() => {
    const f = document.getElementById("wm-goo");
    const [blur, soft] = f.querySelectorAll("feGaussianBlur");
    const [mat, grain] = f.querySelectorAll("feColorMatrix");
    const disp = f.querySelector("feDisplacementMap");
    return { blur, soft, mat, grain, disp };
  })();
  // Scroll / hover goo goes on LAB only; T never changes. The intro melts the whole word.
  const lab = logo.querySelector(".lab-final");
  let fxOn = null;
  function goo(t, out, el = lab) {
    if (t < 0.01) { if (fxOn) { fxOn.style.filter = "none"; fxOn = null; } return; }
    fx.blur.setAttribute("stdDeviation", (t * (out ? 4.2 : 3)).toFixed(2));
    const r = 1 + t * (out ? 9 : 7), i = out ? t * 0.35 : t * 2.6;
    fx.mat.setAttribute("values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${r.toFixed(2)} ${(-i).toFixed(2)}`);
    fx.disp.setAttribute("scale", (t * 5.5).toFixed(2));
    fx.soft.setAttribute("stdDeviation", (0.3 + t * 0.45).toFixed(2));
    const a = Math.min(0.42, 0.5 * t);
    fx.grain.setAttribute("values", `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${(a * 1.6).toFixed(3)} 0 0 0 ${(1 - a).toFixed(3)}`);
    if (fxOn !== el) { if (fxOn) fxOn.style.filter = "none"; el.style.filter = "url(#wm-goo)"; fxOn = el; }
  }

  // LAB blurs only with scroll speed; hovering the logo does nothing.
  const wm = { vel: 0, pPrev: 0 };
  function wordmarkTick(dt, p) {
    let n = p - wm.pPrev;
    wm.pPrev = p;
    if (Math.abs(n) > 3) n = 0;
    const i = dt > 0 ? Math.abs(n) / dt : 0;
    wm.vel += (i - wm.vel) * (1 - Math.exp(-dt / (i > wm.vel ? 0.08 : 0.22)));
    goo(reduced ? 0 : smooth(3.4, 8.5, wm.vel), false);
  }

  // ---------- Mouse follower ----------
  const cursorTick = (() => {
    const el = document.querySelector(".cursor"), swing = el.querySelector(".cursor-swing"), tip = el.querySelector(".cursor-tip .t");
    if (reduced || !matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
    const at = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, lag = { x: 0, y: 0 }, v = { x: 0, y: 0 };
    let inside = false, rot = 0, nextLook = 0, quietUntil = 0;
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      at.x = e.clientX; at.y = e.clientY;
      if (!inside) { // appear under the pointer, not flying in from the old spot
        inside = true; pos.x = lag.x = at.x; pos.y = lag.y = at.y; v.x = v.y = 0;
        el.classList.add("in");
      }
      nextLook = Math.min(nextLook, performance.now() + 30); // look soon, but not on every frame while moving
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { inside = false; el.classList.remove("in"); });
    addEventListener("wheel", () => { quietUntil = performance.now() + 160; nextLook = 0; }, { passive: true }); // the name hides while scrolling

    // What is under the pointer. Also checked while the mouse rests, because the cards and names move by themselves.
    function look(now) {
      const hit = document.elementFromPoint(at.x, at.y);
      const target = hit && hit.closest("a, button, .card, .name"), item = target && target.closest(".card, .name");
      const named = !!item && !item.matches(".quiet") && now >= quietUntil;
      const soon = !!target && target.matches(".later.say"); // List was clicked before it is open
      if (soon) tip.textContent = "Coming Soon";
      if (named) tip.textContent = item.getAttribute("aria-label") || item.textContent;
      el.classList.toggle("over", !!target);
      el.classList.toggle("light", !!target && target.matches(".call, .pop-close, a.go"));
      el.classList.toggle("tip", named || soon);
      el.classList.toggle("left", at.x > innerWidth - 260);
    }

    return (dt, now) => {
      if (!inside) return;
      if (now >= nextLook) { nextLook = now + 100; look(now); }
      const f = dt * 60, k = 0.16, damp = Math.pow(0.72, f);
      for (const a of ["x", "y"]) {
        // 16% of the way on every screen refresh, exactly like the reference (so it is quicker on 120Hz screens)
        pos[a] += (at[a] - pos[a]) * k;
        v[a] = (v[a] + (pos[a] - lag[a]) * 0.06 * f) * damp; // the name pill swings a little behind the ring
        lag[a] += v[a] * f;
      }
      rot += (clamp(v.x * 0.5, -3, 3) - rot) * Math.min(1, 0.9 * f);
      el.style.transform = `translate3d(${pos.x.toFixed(2)}px,${pos.y.toFixed(2)}px,0)`;
      swing.style.transform = `translate3d(${(lag.x - pos.x).toFixed(2)}px,${(lag.y - pos.y).toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg)`;
    };
  })();

  // ---------- Nav: the orange dot sits on the tab you clicked ----------
  document.querySelectorAll(".nav a").forEach((a, i, all) => {
    a.addEventListener("click", (e) => {
      if (!a.getAttribute("href").startsWith("#")) { sessionStorage.setItem("tlab-skip-intro", "1"); return; } // a real page: just go there
      e.preventDefault(); // "#..." pages are not built yet
      all.forEach((b) => b.removeAttribute("aria-current"));
      a.setAttribute("aria-current", "page");
    });
  });

  // ---------- Phone menu: the round button opens the nav as a full page ----------
  const burger = document.querySelector(".burger");
  function setNav(open) {
    body.classList.toggle("nav-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  burger.addEventListener("click", () => setNav(!body.classList.contains("nav-open")));
  document.querySelector(".nav").addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
  phone.addEventListener("change", () => setNav(false));

  // ---------- Small motions ----------
  // Cut a word into letters (.ro, --k is the number). Each letter keeps the exact place it had, so the kerning does not change.
  function split(el) {
    const text = el.textContent, node = el.firstChild, size = parseFloat(getComputedStyle(el).fontSize), r = document.createRange();
    const left = (n, i) => { r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect().left - el.getBoundingClientRect().left; }; // from the start of the word: the button moves as it changes width
    const zoom = el.offsetWidth / el.getBoundingClientRect().width || 1; // the word may sit in something scaled
    const want = [...text].map((_, i) => left(node, i));
    el.innerHTML = `<span class="sr"></span><span class="ros" aria-hidden="true"></span>`;
    el.firstChild.textContent = text;
    const ros = [...text].map((c, i) => {
      const s = document.createElement("span");
      s.className = "ro"; s.textContent = c === " " ? "\u00a0" : c; s.dataset.c = s.textContent; s.style.setProperty("--k", i);
      el.lastChild.appendChild(s);
      return s;
    });
    ros.forEach((s, i) => { s.style.marginLeft = `${((want[i] - left(s.firstChild, 0)) * zoom / size).toFixed(4)}em`; });
  }
  // Menu words and Book a call: the letters roll up one after the other (the hover is in styles.css)
  if (!reduced && matchMedia("(hover: hover)").matches && !phone.matches) {
    document.fonts.ready.then(() => document.querySelectorAll(".nav .t, .call .t").forEach((t) => { split(t); t.classList.add("roll"); }));
  }
  // Buttons give a little when pressed and spring back
  if (!reduced) {
    let held = null;
    const free = () => {
      if (!held) return;
      held.animate([{ scale: 0.95 }, { scale: 1.025, offset: 0.4 }, { scale: 0.995, offset: 0.7 }, { scale: 1 }], { duration: 480, easing: "ease-out" });
      held.getAnimations().filter((a) => a.id === "press").forEach((a) => a.cancel());
      held = null;
    };
    addEventListener("pointerdown", (e) => {
      const el = e.target.closest(".call, a.go, .pop-close, .toggle, .chip, .burger");
      if (!el) return;
      held = el;
      el.animate([{ scale: 1 }, { scale: 0.95 }], { id: "press", duration: 110, easing: "ease-out", fill: "forwards" });
    });
    addEventListener("pointerup", free);
    addEventListener("pointercancel", free);
  }

  return { body, logo, reduced, phone, clamp, mod, smooth, goo, wm, wordmarkTick, cursorTick, split };
})();
