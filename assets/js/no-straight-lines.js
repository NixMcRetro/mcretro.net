(() => {
  "use strict";
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll("[data-no-straight-toggle]")];
  if (!buttons.length) return;
  const key = "mcretro-no-straight-lines";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ruleSelector = [
    ".main-nav", ".sidebar", ".widget", ".post-entry", ".pagination-bar",
    ".post-navigation", ".archive-month-header", ".nest-year-title",
    ".chirp-blog-list + .pagination-wrapper", ".chirp-profile", ".chirp-page-intro",
    ".about-panel[open] > summary", ".nav-list li", ".chirp-flock-more"
  ].join(",");
  let enabled = false;
  try { enabled = sessionStorage.getItem(key) === "1"; } catch (_) {}
  let marked = [];
  let refreshFrame = 0;
  function clearRules() {
    for (const element of marked) {
      element.classList.remove("no-straight-top", "no-straight-bottom", "no-straight-position");
      element.style.removeProperty("--no-straight-top-ink");
      element.style.removeProperty("--no-straight-bottom-ink");
    }
    marked = [];
  }
  function refreshRules() {
    refreshFrame = 0;
    clearRules();
    if (!enabled || !CSS.supports("mask-image", 'url("/assets/images/footer/wonky-rule.svg")') &&
        !CSS.supports("-webkit-mask-image", 'url("/assets/images/footer/wonky-rule.svg")')) return;
    // Read every border before writing classes; this keeps layout work bounded.
    const rules = [...document.querySelectorAll(ruleSelector)].map(element => {
      const style = getComputedStyle(element);
      const visible = side => {
        const width = parseFloat(style.getPropertyValue("border-" + side + "-width"));
        const kind = style.getPropertyValue("border-" + side + "-style");
        const colour = style.getPropertyValue("border-" + side + "-color");
        return width > 0 && kind !== "none" && kind !== "hidden" &&
          colour !== "transparent" && colour !== "rgba(0, 0, 0, 0)" ? colour : "";
      };
      return { element, top: visible("top"), bottom: visible("bottom"), position: style.position };
    });
    for (const {element, top, bottom, position} of rules) {
      if (!top && !bottom) continue;
      if (position === "static") element.classList.add("no-straight-position");
      if (top) {
        element.style.setProperty("--no-straight-top-ink", top);
        element.classList.add("no-straight-top");
      }
      if (bottom) {
        element.style.setProperty("--no-straight-bottom-ink", bottom);
        element.classList.add("no-straight-bottom");
      }
      marked.push(element);
    }
  }
  function scheduleRules() {
    if (!refreshFrame) refreshFrame = requestAnimationFrame(refreshRules);
  }
  function setMode(value) {
    enabled = value;
    root.toggleAttribute("data-no-straight-lines", enabled);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(enabled));
      if (button.hasAttribute("data-no-straight-exit-only")) button.hidden = !enabled;
    }
    try { sessionStorage.setItem(key, enabled ? "1" : "0"); } catch (_) {}
    if (enabled) scheduleRules(); else clearRules();
  }
  let canvas, ctx, particles = [], animation = 0;
  const colours = ["#ff3658", "#ff9d24", "#ffe74a", "#36db76", "#29b9ff", "#b668ff", "#ff77d9"];
  function finishGlitter() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    particles = [];
    if (canvas) canvas.remove();
    canvas = ctx = null;
  }
  function fitCanvas() {
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function drawGlitter(now) {
    animation = 0;
    if (!ctx || reducedMotion.matches) { finishGlitter(); return; }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter(p => now - p.start < p.life);
    for (const p of particles) {
      const seconds = (now - p.start) / 1000;
      const progress = (now - p.start) / p.life;
      const drag = (1 - Math.exp(-2.3 * seconds)) / 2.3;
      const x = p.x + p.vx * drag;
      const y = p.y + p.vy * drag + 210 * seconds * seconds;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.spin * seconds);
      ctx.globalAlpha = Math.max(0, 1 - progress * progress);
      ctx.fillStyle = p.colour;
      const size = p.size * (1 - progress * .45);
      if (p.star) {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const angle = i * Math.PI / 4;
          const radius = i % 2 ? size * .22 : size;
          const sx = Math.cos(angle) * radius, sy = Math.sin(angle) * radius;
          if (!i) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-size / 2, -size / 2, size, size);
      }
      ctx.restore();
    }
    if (particles.length) animation = requestAnimationFrame(drawGlitter);
    else finishGlitter();
  }
  function burst(rect) {
    if (reducedMotion.matches) return;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "no-straight-glitter";
      canvas.setAttribute("aria-hidden", "true");
      ctx = canvas.getContext("2d");
      if (!ctx) { canvas = null; return; }
      document.body.appendChild(canvas);
      fitCanvas();
    }
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const start = performance.now();
    for (let i = 0; i < 120; i++) {
      // Bias the burst upwards so glitter is visible when the footer is at the bottom.
      const angle = -Math.PI + Math.random() * Math.PI;
      const speed = 170 + Math.random() * 620;
      particles.push({x, y, start, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60, size: 2 + Math.random() * 5,
        spin: (Math.random() - .5) * 13, life: 850 + Math.random() * 650,
        colour: colours[i % colours.length], star: i % 3 === 0});
    }
    if (particles.length > 360) particles.splice(0, particles.length - 360);
    if (!animation) animation = requestAnimationFrame(drawGlitter);
  }
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const rect = button.getBoundingClientRect();
      setMode(!enabled);
      burst(rect);
    });
  }
  window.addEventListener("resize", () => {
    if (enabled) scheduleRules();
    if (canvas) fitCanvas();
  }, {passive: true});
  new MutationObserver(() => { if (enabled) scheduleRules(); })
    .observe(root, {attributes: true, attributeFilter: ["data-theme"]});
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) finishGlitter();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && enabled && !event.defaultPrevented &&
        !event.target.closest("input, textarea, select, [contenteditable], dialog[open]")) setMode(false);
  });
  setMode(enabled);
})();
