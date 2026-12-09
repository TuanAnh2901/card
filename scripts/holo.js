(function () {
  "use strict";

  const ROOT_SELECTOR = "[data-holo]";

  function init(root = document.querySelector(ROOT_SELECTOR)) {
    if (!root) return { destroy() {} };

    const card = root.querySelector(".profile-card");
    const spot = root.querySelector(".holo-spot");
    const sheen = root.querySelector(".holo-sheen");
    const rim = root.querySelector(".card-rim");
    if (!card || !spot || !sheen || !rim) return { destroy() {} };

    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    // Pointer lights and tile highlights are user-driven. The profile card itself
    // stays flat; only the Connection tiles tilt (handled by holo-max.js).
    if (!pointerQuery.matches) return { destroy() {} };

    let frameId = 0;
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
      clearTile();
      root.classList.remove("is-active");
      rim.style.opacity = "0";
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
      pointerX = 0;
      pointerY = 0;
      clearTile();
      root.classList.remove("is-active");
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
    }

    function onVisibilityChange() {
      if (document.hidden) reset();
    }

    function onWindowBlur() {
      reset();
    }

    root.addEventListener("pointerenter", onPointerEnter);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);

    return { destroy };
  }

  window.HoloCard = { init };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => init());
  } else {
    init();
  }
})();
