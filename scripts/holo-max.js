(function () {
  "use strict";

  const ROOT_SELECTOR = "[data-holo]";
  const PARTICLE_COUNT = 24;
  const MAX_TILE_TILT = 8;

  function init(root = document.querySelector(ROOT_SELECTOR)) {
    if (!root || root.dataset.holoC !== "max" || root.classList.contains("is-max")) {
      return { destroy() {} };
    }

    const canvas = root.querySelector(".holo-canvas");
    if (!canvas || typeof canvas.getContext !== "function") {
      return { destroy() {} };
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    // Tile tilt is pointer-driven, not autoplay. Keep it available under reduced
    // motion; only the continuous particle canvas is skipped.
    if (!pointerQuery.matches) {
      return { destroy() {} };
    }
    let reduceMotion = motionQuery.matches;

    const ctx = canvas.getContext("2d");
    if (!ctx) return { destroy() {} };

    const tiles = Array.from(root.querySelectorAll(".platform"));
    const particles = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
      const depth = 0.35 + Math.random() * 0.65;
      return {
        x: Math.random(),
        y: Math.random(),
        radius: 0.7 + Math.random() * 1.8,
        depth,
        drift: 0.002 + Math.random() * 0.006,
        alpha: 0.12 + Math.random() * 0.28,
        phase: index * 0.7,
      };
    });

    let frameId = 0;
    let width = 1;
    let height = 1;
    let lastTime = 0;
    let running = false;
    let destroyed = false;

    root.classList.add("is-max");

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));

      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function paint(time) {
      frameId = 0;
      if (destroyed || !running) return;

      const delta = lastTime ? Math.min(32, time - lastTime) : 16;
      lastTime = time;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      for (const particle of particles) {
        particle.y -= particle.drift * delta * 0.06;
        particle.x += Math.sin(time * 0.00018 + particle.phase) * 0.0008 * delta * 0.06;

        if (particle.y < -0.05) particle.y = 1.05;
        if (particle.x < -0.05) particle.x = 1.05;
        if (particle.x > 1.05) particle.x = -0.05;

        const twinkle = 0.7 + Math.sin(time * 0.0012 + particle.phase) * 0.3;
        const radius = particle.radius * particle.depth;

        ctx.beginPath();
        ctx.fillStyle =
          "rgba(176, 236, 230, " +
          (particle.alpha * particle.depth * twinkle).toFixed(3) +
          ")";
        ctx.arc(particle.x * width, particle.y * height, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      frameId = window.requestAnimationFrame(paint);
    }

    function start() {
      if (reduceMotion || running || destroyed) return;
      running = true;
      lastTime = 0;
      frameId = window.requestAnimationFrame(paint);
    }

    function stop() {
      running = false;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    function onVisibilityChange() {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    }

    function onResize() {
      resize();
    }

    function onTileMove(event) {
      const tile = event.currentTarget;
      const rect = tile.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      tile.style.setProperty("--tile-rx", (-ny * 2 * MAX_TILE_TILT).toFixed(2) + "deg");
      tile.style.setProperty("--tile-ry", (nx * 2 * MAX_TILE_TILT).toFixed(2) + "deg");
    }

    function onTileLeave(event) {
      event.currentTarget.style.removeProperty("--tile-rx");
      event.currentTarget.style.removeProperty("--tile-ry");
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      root.classList.remove("is-max");
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionQuery.removeEventListener("change", onMotionChange);
      for (const tile of tiles) {
        tile.removeEventListener("pointermove", onTileMove);
        tile.removeEventListener("pointerleave", onTileLeave);
        tile.style.removeProperty("--tile-rx");
        tile.style.removeProperty("--tile-ry");
      }
      ctx.clearRect(0, 0, width, height);
    }

    function onMotionChange(event) {
      reduceMotion = event.matches;
      if (reduceMotion) {
        stop();
      } else {
        start();
      }
    }

    resize();
    start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionChange);
    for (const tile of tiles) {
      tile.addEventListener("pointermove", onTileMove);
      tile.addEventListener("pointerleave", onTileLeave);
    }

    return { destroy };
  }

  window.HoloMax = { init };

  function boot() {
    const root = document.querySelector(ROOT_SELECTOR);
    if (root && root.dataset.holoC === "max") init(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else if (document.readyState === "interactive") {
    window.requestAnimationFrame(boot);
  } else {
    boot();
  }
})();
