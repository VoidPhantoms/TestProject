/* VOIDPHANTOMS site loader — the original transparent isometric-room sequence. */
(() => {
  "use strict";

  const overlay = document.getElementById("site-loader");
  const video = document.getElementById("site-loader-media");
  const replay = document.getElementById("replayLoader");
  if (!overlay || !video || !replay) return;

  const MAX_SCENE_WAIT_MS = 12000;
  const PASS_FALLBACK_MS = 3600;
  const FADE_MS = 390;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const initStartedAt = performance.now();

  let visible = true;
  let sceneReady = false;
  let passComplete = false;
  let playbackFallbackTimer = 0;
  let pollTimer = 0;
  let fadeTimer = 0;

  function clearPlaybackFallback() {
    window.clearTimeout(playbackFallbackTimer);
    playbackFallbackTimer = 0;
  }

  function maybeReveal() {
    if (visible && sceneReady && passComplete) revealPage();
  }

  function completePass() {
    if (passComplete) return;
    clearPlaybackFallback();
    passComplete = true;
    maybeReveal();
  }

  function schedulePlaybackFallback() {
    if (passComplete || !visible) return;
    clearPlaybackFallback();
    playbackFallbackTimer = window.setTimeout(completePass, PASS_FALLBACK_MS);
  }

  function startVideoAtBeginning() {
    clearPlaybackFallback();
    video.pause();

    const playFromStart = () => {
      if (!visible || passComplete) return;
      try {
        video.currentTime = 0;
      } catch (_) {
        // The first decoded frame is used if the browser cannot seek yet.
      }

      const attempt = video.play();
      if (attempt && typeof attempt.catch === "function") {
        attempt.catch(schedulePlaybackFallback);
      }
    };

    if (video.readyState >= 1) {
      playFromStart();
    } else {
      video.addEventListener("loadedmetadata", playFromStart, { once: true });
      schedulePlaybackFallback();
    }
  }

  function handleVideoEnded() {
    if (sceneReady) {
      completePass();
    } else {
      startVideoAtBeginning();
    }
  }

  function revealPage() {
    if (!visible) return;
    visible = false;
    clearPlaybackFallback();
    window.clearTimeout(pollTimer);
    overlay.classList.add("is-leaving");
    overlay.setAttribute("aria-hidden", "true");
    video.pause();
    fadeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove("is-leaving");
      replay.hidden = reducedMotion.matches;
      replay.disabled = reducedMotion.matches;
    }, reducedMotion.matches ? 0 : FADE_MS);
  }

  function startReplay() {
    if (reducedMotion.matches) return;
    window.clearTimeout(fadeTimer);
    visible = true;
    passComplete = false;
    overlay.hidden = false;
    overlay.classList.remove("is-leaving");
    overlay.setAttribute("aria-hidden", "false");
    startVideoAtBeginning();
  }

  function waitForScene() {
    if (window.sceneReady === true || performance.now() - initStartedAt >= MAX_SCENE_WAIT_MS) {
      sceneReady = true;
      replay.disabled = reducedMotion.matches;
      maybeReveal();
      return;
    }
    pollTimer = window.setTimeout(waitForScene, 40);
  }

  function handleMotionPreferenceChange(event) {
    replay.hidden = event.matches;
    replay.disabled = event.matches || !sceneReady;
    if (event.matches && visible) revealPage();
  }

  replay.disabled = true;
  replay.hidden = reducedMotion.matches;
  replay.addEventListener("click", startReplay);
  video.addEventListener("ended", handleVideoEnded);
  video.addEventListener("error", schedulePlaybackFallback);
  reducedMotion.addEventListener?.("change", handleMotionPreferenceChange);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && visible && !overlay.hidden) revealPage();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      video.pause();
    } else if (visible && !passComplete) {
      const attempt = video.play();
      if (attempt && typeof attempt.catch === "function") {
        attempt.catch(schedulePlaybackFallback);
      }
    }
  });

  window.addEventListener("pagehide", () => {
    clearPlaybackFallback();
    video.pause();
  }, { once: true });

  waitForScene();

  if (reducedMotion.matches) {
    visible = false;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    video.pause();
    return;
  }

  startVideoAtBeginning();
})();
