(() => {
  const { body, reduced, cursorTick } = window.TLAB; // shared.js
  const words = [...document.querySelectorAll(".about .w")];
  words.forEach((el, i) => {
    el.style.setProperty("--n", i);
    if (el.matches(".key")) el.addEventListener("pointerenter", () => words.forEach((w, k) => w.style.setProperty("--d", Math.abs(k - i)))); // the blur spreads out from this word
  });

  // ---------- The three icons do their job when you point at the word (or tap it) ----------
  const io = "cubic-bezier(.65,0,.35,1)", snap = "cubic-bezier(.34,1.5,.64,1)";
  const jobs = {
    // The pen goes to the left, signs a line across the tile and comes back; the line follows it out
    hot(svg) {
      const pen = svg.querySelector(".pen"), line = svg.querySelector(".pen-line"), len = line.getTotalLength(), steps = 28, ms = 1500;
      const at = (t) => { const p = line.getPointAtLength(len * t); return `translate(${(p.x - 1.75).toFixed(2)}px, ${(p.y - 22.25).toFixed(2)}px) rotate(${(Math.sin(t * 9) * 7).toFixed(2)}deg)`; };
      const keys = [{ transform: "none", easing: io }];
      for (let i = 0; i <= steps; i++) keys.push({ transform: at(i / steps), offset: 0.2 + 0.48 * i / steps, easing: i === steps ? io : "linear" });
      keys.push({ transform: "none" });
      line.style.strokeDasharray = `${len} ${len}`;
      line.animate([
        { opacity: 1, strokeDashoffset: len }, { opacity: 1, strokeDashoffset: len, offset: 0.2 }, { opacity: 1, strokeDashoffset: 0, offset: 0.68, easing: io }, { opacity: 1, strokeDashoffset: -len },
      ], ms);
      return pen.animate(keys, ms);
    },
    // The brackets open, three lines of code are typed between them, then everything snaps shut
    ink(svg) {
      const ms = 1500, [l, r] = svg.querySelectorAll(".br");
      [[l, -11], [r, 11]].forEach(([el, x]) => el.animate([{ transform: "none", easing: snap }, { transform: `translateX(${x}px)`, offset: 0.24 }, { transform: `translateX(${x}px)`, offset: 0.74, easing: snap }, { transform: "none" }], ms));
      svg.querySelector(".typed").animate([{ opacity: 1 }, { opacity: 1 }], ms);
      svg.querySelectorAll(".typed rect").forEach((el, i) => {
        const a = 0.2 + i * 0.13;
        el.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(0)", offset: a, easing: "steps(6)" }, { transform: "none", offset: a + 0.15 }, { transform: "none", offset: 0.68, easing: io }, { transform: "scaleX(0)", offset: 0.8 }, { transform: "scaleX(0)" }], ms);
      });
      return svg.querySelector(".slash").animate([{ transform: "none", easing: io }, { transform: "rotate(-19deg) scaleY(0)", offset: 0.18 }, { transform: "rotate(-19deg) scaleY(0)", offset: 0.78, easing: snap }, { transform: "none" }], ms);
    },
    // The squares chase each other around the four corners; one is orange on its way
    pale(svg) {
      const ring = [[0, 0], [12, 0], [12, 12], [0, 12]], ms = 1500;
      return [...svg.querySelectorAll(".sq")].map((el, i) => {
        const keys = [];
        for (let n = 0; n <= 8; n++) { // odd steps are halfway between two corners: small there, so they pass without touching
          const p = ring[(i + (n >> 1)) % 4], q = ring[(i + ((n + 1) >> 1)) % 4];
          keys.push({ transform: `translate(${(p[0] + q[0]) / 2 - ring[i][0]}px, ${(p[1] + q[1]) / 2 - ring[i][1]}px) scale(${n % 2 ? 0.55 : 1})`, easing: n % 2 ? "cubic-bezier(.25,1,.5,1)" : "cubic-bezier(.5,0,.75,0)" });
        }
        if (!i) el.animate([{ fill: "#141414" }, { fill: "#f84620", offset: 0.12 }, { fill: "#f84620", offset: 0.85 }, { fill: "#141414" }], ms);
        return el.animate(keys, ms);
      })[0];
    },
  };
  if (!reduced) document.querySelectorAll(".key .tile").forEach((tile) => {
    const job = jobs[["hot", "ink", "pale"].find((c) => tile.classList.contains(c))];
    let run = null;
    tile.closest(".key").addEventListener("pointerenter", () => {
      if (!body.classList.contains("in") || (run && run.playState === "running")) return; // let a running one finish
      run = job(tile.firstChild);
    });
  });

  body.classList.add("ready");
  setTimeout(() => body.classList.add("in"), 1900); // everything has risen in: pointing at a word may now dim the others
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    cursorTick(dt, now);
    requestAnimationFrame(frame);
  });
})();
