/* VOIDPHANTOMS site loader — the uploaded isometric-room sequence. */
(() => {
  "use strict";

  const overlay = document.getElementById("site-loader");
  const video = document.getElementById("site-loader-media");
  const replay = document.getElementById("replayLoader");
  if (!overlay || !video) return;

  const MAX_SCENE_WAIT_MS = 12000;
  const PLAYBACK_FALLBACK_MS = 3600;
  const FADE_MS = 390;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const initStartedAt = performance.now();

  let visible = true;
  let sceneReady = false;
  let passComplete = false;
  let playbackFallbackTimer = 0;
  let scenePollTimer = 0;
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
    if (!visible || passComplete) return;
    clearPlaybackFallback();
    playbackFallbackTimer = window.setTimeout(completePass, PLAYBACK_FALLBACK_MS);
  }

  function playFromCurrentPosition() {
    if (!visible || passComplete) return;

    // A watchdog is armed before play() and cleared by the actual "playing" event.
    // Successful playback must never be mistaken for a stalled animation.
    schedulePlaybackFallback();
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(schedulePlaybackFallback);
    }
  }

  function startVideoAtBeginning() {
    if (!visible || passComplete) return;
    clearPlaybackFallback();
    video.pause();

    const begin = () => {
      if (!visible || passComplete) return;
      try {
        video.currentTime = 0;
      } catch (_) {
        // If seeking is unavailable yet, playback starts at its first decoded frame.
      }
      playFromCurrentPosition();
    };

    if (video.readyState >= 1) {
      begin();
    } else {
      video.addEventListener("loadedmetadata", begin, { once: true });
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
    window.clearTimeout(scenePollTimer);
    overlay.classList.add("is-leaving");
    overlay.setAttribute("aria-hidden", "true");
    video.pause();

    fadeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove("is-leaving");
      if (replay) {
        replay.hidden = reducedMotion.matches;
        replay.disabled = reducedMotion.matches;
      }
    }, reducedMotion.matches ? 0 : FADE_MS);
  }

  function startReplay() {
    if (reducedMotion.matches || !replay) return;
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
      if (replay) replay.disabled = false;
      maybeReveal();
      return;
    }
    scenePollTimer = window.setTimeout(waitForScene, 40);
  }

  function handleMotionPreferenceChange(event) {
    if (replay) {
      replay.hidden = event.matches;
      replay.disabled = event.matches || !sceneReady;
    }
    if (event.matches && visible) revealPage();
  }

  if (replay) {
    replay.disabled = true;
    replay.hidden = reducedMotion.matches;
    replay.addEventListener("click", startReplay);
  }

  video.addEventListener("playing", clearPlaybackFallback);
  video.addEventListener("waiting", schedulePlaybackFallback);
  video.addEventListener("stalled", schedulePlaybackFallback);
  video.addEventListener("ended", handleVideoEnded);
  video.addEventListener("error", schedulePlaybackFallback);
  reducedMotion.addEventListener?.("change", handleMotionPreferenceChange);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && visible && !overlay.hidden) revealPage();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearPlaybackFallback();
      video.pause();
    } else if (visible && !passComplete) {
      playFromCurrentPosition();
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
