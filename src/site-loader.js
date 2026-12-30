/* VOIDPHANTOMS site loader — plays the uploaded reference clip once before revealing the scene. */
(() => {
  "use strict";

  const overlay = document.getElementById("site-loader");
  const video = document.getElementById("site-loader-media");
  const replay = document.getElementById("replayLoader");
  const status = document.getElementById("status");
  if (!overlay || !video || !replay) return;

  const MINIMUM_VISIBLE_MS = 3100;
  const MAXIMUM_WAIT_MS = 12000;
  const FADE_MS = 390;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pageStartedAt = performance.now();
  let hideTimer = 0;
  let pollTimer = 0;
  let fadeTimer = 0;
  let visible = true;
  let focusTarget = null;

  function playReference() {
    if (reducedMotion.matches) return;
    const playback = video.play();
    if (playback && typeof playback.catch === "function") {
      playback.catch(() => {
        // The poster remains visible if autoplay is unavailable in the browser.
      });
    }
  }

  function revealPage(restoreFocus = false) {
    if (!visible) return;
    visible = false;
    window.clearTimeout(hideTimer);
    window.clearTimeout(pollTimer);
    overlay.classList.add("is-leaving");
    overlay.setAttribute("aria-hidden", "true");
    video.pause();
    fadeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove("is-leaving");
      if (restoreFocus && focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus({ preventScroll: true });
      }
    }, reducedMotion.matches ? 0 : FADE_MS);
  }

  function startReplay() {
    if (reducedMotion.matches) {
      if (status) status.textContent = "Loading animation is disabled by reduced-motion settings";
      return;
    }
    window.clearTimeout(hideTimer);
    window.clearTimeout(pollTimer);
    window.clearTimeout(fadeTimer);
    focusTarget = replay;
    visible = true;
    overlay.hidden = false;
    overlay.classList.remove("is-leaving");
    overlay.setAttribute("aria-hidden", "false");
    try {
      video.currentTime = 0;
    } catch (_) {
      // Metadata may still be loading; playback will begin at the first available frame.
    }
    playReference();
    hideTimer = window.setTimeout(() => revealPage(true), MINIMUM_VISIBLE_MS);
  }

  function waitForScene() {
    const elapsed = performance.now() - pageStartedAt;
    if (window.sceneReady === true || elapsed >= MAXIMUM_WAIT_MS) {
      const remaining = Math.max(0, MINIMUM_VISIBLE_MS - elapsed);
      hideTimer = window.setTimeout(() => revealPage(false), remaining);
      return;
    }
    pollTimer = window.setTimeout(waitForScene, 40);
  }

  replay.addEventListener("click", startReplay);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && visible && !overlay.hidden) revealPage(true);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
    else if (visible) playReference();
  });
  window.addEventListener("pagehide", () => video.pause(), { once: true });

  if (reducedMotion.matches) {
    visible = false;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    video.pause();
    return;
  }

  playReference();
  waitForScene();
})();
