(() => {
  const { body, cursorTick } = window.TLAB; // shared.js
  const words = [...document.querySelectorAll(".about .w")];
  words.forEach((el, i) => {
    el.style.setProperty("--n", i);
    if (el.matches(".key")) el.addEventListener("pointerenter", () => words.forEach((w, k) => w.style.setProperty("--d", Math.abs(k - i)))); // the blur spreads out from this word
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
