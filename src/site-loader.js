/* VOIDPHANTOMS site loader — the uploaded isometric-room sequence. */
(() => {
  "use strict";

  const overlay = document.getElementById("site-loader");
  const video = document.getElementById("site-loader-media");
  const replay = document.getElementById("replayLoader");
  if (!overlay || !video || !replay) return;

  const MIN_PASS_MS = 3300;
  const MAX_SCENE_WAIT_MS = 12000;
  const FADE_MS = 390;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const initStartedAt = performance.now();

  let visible = true;
  let sceneReady = false;
  let passRemaining = MIN_PASS_MS;
  let passStartedAt = 0;
  let passComplete = false;
  let passTimer = 0;
  let pollTimer = 0;
  let fadeTimer = 0;

  function pausePassClock() {
    if (passTimer) {
      window.clearTimeout(passTimer);
      passTimer = 0;
      passRemaining = Math.max(0, passRemaining - (performance.now() - passStartedAt));
    }
  }

  function maybeReveal() {
    if (visible && sceneReady && passComplete) revealPage();
  }

  function schedulePassClock() {
    if (!visible || document.hidden || passComplete) return;
    passStartedAt = performance.now();
    passTimer = window.setTimeout(() => {
      passTimer = 0;
      passRemaining = 0;
      passComplete = true;
      maybeReveal();
    }, passRemaining);
  }

  function startVideoAtBeginning() {
    video.pause();
    try {
      video.currentTime = 0;
    } catch (_) {
      // If metadata is not ready yet, the browser starts from the first available frame.
    }
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {
        // The matching poster remains visible if autoplay is unavailable.
      });
    }
  }

  function revealPage() {
    if (!visible) return;
    visible = false;
    pausePassClock();
    window.clearTimeout(pollTimer);
    overlay.classList.add("is-leaving");
    overlay.setAttribute("aria-hidden", "true");
    video.pause();
    fadeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove("is-leaving");
      replay.disabled = false;
    }, reducedMotion.matches ? 0 : FADE_MS);
  }

  function startReplay() {
    if (reducedMotion.matches) return;
    window.clearTimeout(fadeTimer);
    pausePassClock();
    visible = true;
    passRemaining = MIN_PASS_MS;
    passComplete = false;
    overlay.hidden = false;
    overlay.classList.remove("is-leaving");
    overlay.setAttribute("aria-hidden", "false");
    startVideoAtBeginning();
    schedulePassClock();
  }

  function waitForScene() {
    if (window.sceneReady === true || performance.now() - initStartedAt >= MAX_SCENE_WAIT_MS) {
      sceneReady = true;
      replay.disabled = false;
      maybeReveal();
      return;
    }
    pollTimer = window.setTimeout(waitForScene, 40);
  }

  replay.disabled = true;
  replay.addEventListener("click", startReplay);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && visible && !overlay.hidden) revealPage();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pausePassClock();
      video.pause();
    } else if (visible) {
      const attempt = video.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
      schedulePassClock();
    }
  });

  window.addEventListener("pagehide", () => {
    pausePassClock();
    video.pause();
  }, { once: true });

  if (reducedMotion.matches) {
    visible = false;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    replay.disabled = false;
    video.pause();
    return;
  }

  startVideoAtBeginning();
  schedulePassClock();
  waitForScene();

  reducedMotion.addEventListener?.("change", (event) => {
    if (event.matches && visible) revealPage();
  });
})();
