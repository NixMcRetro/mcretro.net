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
    if (enabled) scheduleRules(); else { clearRules(); finishGlitter(); resetTrail(); }
  }
  let canvas, ctx, particles = [], animation = 0;
  // Choose a pride palette at random, independently of the visitor.
  const palettes = [
    ["#ff3658", "#ff9d24", "#ffe74a", "#36db76", "#29b9ff", "#b668ff"],
    ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"],
    ["#d52d00", "#ef7627", "#ff9a56", "#ffffff", "#d162a4", "#b55690", "#a30262"],
    ["#d60270", "#9b4f96", "#0038a8"],
    ["#fff430", "#ffffff", "#9c59d1", "#2d2d2d"],
    ["#078d70", "#26ceaa", "#98e8c1", "#ffffff", "#7bade3", "#5049d6", "#3d1a78"],
    ["#ff218c", "#ffd800", "#21b1ff"],
    ["#000000", "#a3a3a3", "#ffffff", "#800080"]
  ];
  const rainbow = palettes[0];
  let trailPalette = rainbow;
  let trailIndex = 0;
  let lastTrail = 0, lastX = null, lastY = null;
  function resetTrail() {
    lastTrail = 0;
    lastX = lastY = null;
    trailIndex = 0;
    trailPalette = rainbow;
  }
  function pickPalette() { return palettes[Math.floor(Math.random() * palettes.length)]; }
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
      const y = p.y + p.vy * drag + (p.trail ? 40 : 210) * seconds * seconds;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.spin * seconds);
      ctx.globalAlpha = Math.max(0, 1 - progress * progress);
      ctx.fillStyle = p.colour;
      // A small contrasting shadow keeps both light and dark flag colours visible.
      ctx.shadowColor = p.colour === "#000000" || p.colour === "#2d2d2d" || p.colour === "#0038a8"
        ? "rgba(255,255,255,.8)" : "rgba(0,0,0,.6)";
      ctx.shadowBlur = p.star ? 2 : 1;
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
  function ensureCanvas() {
    if (reducedMotion.matches) return false;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "no-straight-glitter";
      canvas.setAttribute("aria-hidden", "true");
      ctx = canvas.getContext("2d");
      if (!ctx) { canvas = null; return false; }
      document.body.appendChild(canvas);
      fitCanvas();
    }
    return true;
  }
  function queueGlitter() {
    if (particles.length > 360) particles.splice(0, particles.length - 360);
    if (!animation) animation = requestAnimationFrame(drawGlitter);
  }
  function burst(x, y, {count = 80, palette = pickPalette(), upward = false} = {}) {
    if (!ensureCanvas()) return;
    const start = performance.now();
    for (let i = 0; i < count; i++) {
      const angle = upward ? -Math.PI + Math.random() * Math.PI : Math.random() * Math.PI * 2;
      const speed = 150 + Math.random() * 620;
      particles.push({x, y, start, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (upward ? 60 : 0), size: 2 + Math.random() * 5,
        spin: (Math.random() - .5) * 13, life: 850 + Math.random() * 650,
        colour: palette[i % palette.length], star: i % 3 === 0});
    }
    queueGlitter();
  }
  function clickOrigin(event, element) {
    // Keyboard activation has no reliable cursor coordinates.
    if (event.detail > 0 && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      return {x: event.clientX, y: event.clientY};
    }
    const rect = element.getBoundingClientRect();
    return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
  }
  for (const button of buttons) {
    button.addEventListener("click", event => {
      const {x, y} = clickOrigin(event, button);
      const leaving = enabled;
      setMode(!enabled);
      burst(x, y, {count: leaving ? 240 : 120, palette: rainbow, upward: true});
    });
  }
  document.addEventListener("click", event => {
    if (!enabled || reducedMotion.matches || event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target || target.closest("[data-no-straight-toggle]")) return;
    const {x, y} = clickOrigin(event, target);
    const palette = pickPalette();
    trailPalette = palette;
    trailIndex = 0;
    burst(x, y, {palette});
  }, {capture: true, passive: true});
  document.addEventListener("pointermove", event => {
    if (!enabled || reducedMotion.matches || !event.isPrimary ||
        (event.pointerType !== "mouse" && event.pointerType !== "pen")) return;
    const now = performance.now();
    const x = event.clientX, y = event.clientY;
    if (lastX !== null && (now - lastTrail < 32 || Math.hypot(x - lastX, y - lastY) < 5)) return;
    if (!ensureCanvas()) return;
    // The cursor's hotspot is its tip at (2,2); its stem ends near (13,22).
    // Emit behind the stem, never over the active pixel used for clicking.
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const arrow = !target || getComputedStyle(target).cursor.includes("rainbow-cursor.svg");
    const tailX = x + (arrow ? 11 : 4);
    const tailY = y + (arrow ? 20 : 15);
    const dx = lastX === null ? 0 : x - lastX;
    const dy = lastY === null ? 0 : y - lastY;
    const distance = Math.hypot(dx, dy) || 1;
    lastTrail = now;
    lastX = x;
    lastY = y;
    for (let i = 0; i < 2; i++) {
      particles.push({x: tailX + (Math.random() - .5) * 4, y: tailY + (Math.random() - .5) * 4,
        start: now, vx: -dx / distance * 26 + (Math.random() - .5) * 12,
        vy: -dy / distance * 26 + 8 + Math.random() * 12,
        size: 2 + Math.random() * 2.5, spin: (Math.random() - .5) * 5,
        life: 350 + Math.random() * 260, colour: trailPalette[trailIndex++ % trailPalette.length],
        star: i === 0, trail: true});
    }
    queueGlitter();
  }, {passive: true});
  window.addEventListener("pagehide", finishGlitter);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finishGlitter();
  });
  window.addEventListener("resize", () => {
    if (enabled) scheduleRules();
    if (canvas) fitCanvas();
  }, {passive: true});
  new MutationObserver(() => { if (enabled) scheduleRules(); })
    .observe(root, {attributes: true, attributeFilter: ["data-theme"]});
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) { finishGlitter(); resetTrail(); }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && enabled && !event.defaultPrevented &&
        !event.target.closest("input, textarea, select, [contenteditable], dialog[open]")) setMode(false);
  });
  setMode(enabled);
})();
