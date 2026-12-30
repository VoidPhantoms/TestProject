/* VOIDPHANTOMS site loader prototype. Kept separate from the film renderer. */
(() => {
  "use strict";

  const overlay = document.getElementById("site-loader");
  const caption = document.getElementById("loaderCaption");
  const skip = document.getElementById("skipLoader");
  const replay = document.getElementById("replayLoader");
  if (!overlay || !caption || !skip || !replay) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0;
  let removeTimer = 0;
  let returnFocus = null;

  function hideLoader(restoreFocus = false) {
    window.clearTimeout(timer);
    overlay.classList.add("is-leaving");
    overlay.setAttribute("aria-hidden", "true");
    removeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove("is-leaving");
      if (restoreFocus && returnFocus && typeof returnFocus.focus === "function") {
        returnFocus.focus({ preventScroll: true });
      }
    }, reducedMotion.matches ? 0 : 460);
  }

  function showLoader() {
    if (reducedMotion.matches) {
      caption.textContent = "Motion is reduced by your device preference";
      return;
    }
    window.clearTimeout(timer);
    window.clearTimeout(removeTimer);
    returnFocus = replay;
    caption.textContent = "Preparing your experience";
    skip.textContent = "Skip";
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    overlay.classList.remove("is-leaving");
    window.requestAnimationFrame(() => skip.focus({ preventScroll: true }));
    timer = window.setTimeout(() => hideLoader(true), 2600);
  }

  skip.addEventListener("click", () => hideLoader(true));
  replay.addEventListener("click", showLoader);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) hideLoader(true);
  });

  if (reducedMotion.matches) {
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    return;
  }

  if (window.sceneReady === true) {
    timer = window.setTimeout(() => hideLoader(false), 680);
  } else {
    timer = window.setTimeout(() => {
      if (window.sceneReady === true) hideLoader(false);
      else {
        caption.textContent = "The scene is taking longer than expected";
        skip.textContent = "Continue";
        timer = window.setTimeout(() => hideLoader(false), 7000);
      }
    }, 7000);
  }
})();
