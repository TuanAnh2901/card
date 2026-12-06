(function () {
  "use strict";

  const LERP = 0.12;
  const ROOT_SELECTOR = "[data-holo]";

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function init(root = document.querySelector(ROOT_SELECTOR)) {
    if (!root) return { destroy() {} };

    const card = root.querySelector(".profile-card");
    const spot = root.querySelector(".holo-spot");
    const sheen = root.querySelector(".holo-sheen");
    const rim = root.querySelector(".card-rim");
    if (!card || !spot || !sheen || !rim) return { destroy() {} };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (motionQuery.matches || !pointerQuery.matches) return { destroy() {} };

    const MAX_TILT =
      parseFloat(getComputedStyle(root).getPropertyValue("--holo-tilt")) || 1.7;

    let frameId = 0;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let activeTile = null;
    let tileX = 0;
    let tileY = 0;
    let stageRect = null;
    let destroyed = false;

    root.classList.add("is-holo");

    function measure() {
      stageRect = root.getBoundingClientRect();
      return stageRect;
    }

    function schedule() {
      if (!frameId && !destroyed) {
        frameId = window.requestAnimationFrame(frame);
      }
    }

    function frame() {
      frameId = 0;
      if (destroyed) return;

      currentX += (targetX - currentX) * LERP;
      currentY += (targetY - currentY) * LERP;
      card.style.transform =
        "rotateX(" + currentX.toFixed(3) + "deg) " +
        "rotateY(" + currentY.toFixed(3) + "deg) translateZ(0)";

      const rect = stageRect || measure();
      const dx = pointerX - (rect.left + rect.width / 2);
      const dy = pointerY - (rect.top + rect.height / 2);

      spot.style.setProperty("--spot-x", dx.toFixed(1) + "px");
      spot.style.setProperty("--spot-y", dy.toFixed(1) + "px");
      sheen.style.setProperty("--sheen-x", (dx * 0.35).toFixed(1) + "px");
      sheen.style.setProperty("--sheen-y", (dy * 0.2).toFixed(1) + "px");
      rim.style.setProperty("--rim-x", (pointerX - rect.left).toFixed(1) + "px");
      rim.style.setProperty("--rim-y", (pointerY - rect.top).toFixed(1) + "px");

      if (activeTile) {
        activeTile.style.setProperty("--lx", tileX.toFixed(1) + "px");
        activeTile.style.setProperty("--ly", tileY.toFixed(1) + "px");
        activeTile.style.setProperty("--tile-lit", "1");
      }

      const settled =
        Math.abs(targetX - currentX) < 0.01 &&
        Math.abs(targetY - currentY) < 0.01;

      if (!settled) schedule();
    }

    function clearTile() {
      if (activeTile) {
        activeTile.style.setProperty("--tile-lit", "0");
      }
      activeTile = null;
    }

    function onPointerEnter(event) {
      pointerX = event.clientX;
      pointerY = event.clientY;
      stageRect = measure();
      root.classList.add("is-active");
      rim.style.opacity = "1";
      schedule();
    }

    function onPointerMove(event) {
      if (destroyed) return;

      pointerX = event.clientX;
      pointerY = event.clientY;

      stageRect = measure();
      const nx = clamp((event.clientX - stageRect.left) / stageRect.width, 0, 1);
      const ny = clamp((event.clientY - stageRect.top) / stageRect.height, 0, 1);
      targetX = -(ny - 0.5) * 2 * MAX_TILT;
      targetY = (nx - 0.5) * 2 * MAX_TILT;

      const tile =
        event.target instanceof Element
          ? event.target.closest(".platform")
          : null;

      if (tile !== activeTile) {
        clearTile();
        activeTile = tile;
      }

      if (tile) {
        const tileRect = tile.getBoundingClientRect();
        tileX = event.clientX - tileRect.left;
        tileY = event.clientY - tileRect.top;
      }

      schedule();
    }

    function onPointerLeave() {
      targetX = 0;
      targetY = 0;
      clearTile();
      root.classList.remove("is-active");
      rim.style.opacity = "0";
      schedule();
    }

    function onPointerDown(event) {
      if (event.button !== 0 || event.target === null) return;
      const tile =
        event.target instanceof Element
          ? event.target.closest(".platform")
          : null;
      if (!tile) return;

      const rect = tile.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "tile-ripple";
      ripple.style.setProperty("--rx", event.clientX - rect.left + "px");
      ripple.style.setProperty("--ry", event.clientY - rect.top + "px");
      ripple.addEventListener("animationend", () => ripple.remove(), {
        once: true,
      });
      tile.appendChild(ripple);
    }

    function reset() {
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      pointerX = 0;
      pointerY = 0;
      clearTile();
      root.classList.remove("is-active");
      card.style.transform = "";
      rim.style.opacity = "0";
      rim.style.removeProperty("--rim-x");
      rim.style.removeProperty("--rim-y");
      spot.style.removeProperty("--spot-x");
      spot.style.removeProperty("--spot-y");
      sheen.style.removeProperty("--sheen-x");
      sheen.style.removeProperty("--sheen-y");
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      reset();
      root.classList.remove("is-holo");
      root.removeEventListener("pointerenter", onPointerEnter);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      motionQuery.removeEventListener("change", onMotionChange);
    }

    function onVisibilityChange() {
      if (document.hidden) reset();
    }

    function onWindowBlur() {
      reset();
    }

    function onMotionChange(event) {
      if (event.matches) destroy();
    }

    root.addEventListener("pointerenter", onPointerEnter);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    motionQuery.addEventListener("change", onMotionChange);

    return { destroy };
  }

  window.HoloCard = { init };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => init());
  } else {
    init();
  }
})();
