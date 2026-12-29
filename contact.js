(() => {
  const { body, reduced, goo, cursorTick } = window.TLAB; // shared.js

  [...document.querySelector(".chips").children].forEach((el, i) => el.style.setProperty("--n", i));

  // ---------- The word: our logo. Touch a letter and it melts for a moment, like the logo does in the intro ----------
  const letters = [...document.querySelectorAll(".word path")];
  let soft = null, melt = 0, goal = 0;
  function touch(el) {
    if (reduced) return;
    if (soft !== el) { soft = el; melt = 0; }
    goal = 1;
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

  // ---------- Start ----------
  body.classList.add("ready");
  if (!reduced) {
    letters.forEach((el, i) => el.animate([{ transform: "translateY(40%) scaleY(0.6)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 800, delay: 60 + i * 45, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    document.querySelector(".slab").animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.22,1,.36,1)" });
    setInterval(() => { if (!soft && !document.hidden) touch(letters[Math.floor(Math.random() * letters.length)]); }, 3200); // now and then one melts by itself
  }
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    cursorTick(dt, now); meltTick(dt);
    requestAnimationFrame(frame);
  });
})();
