# VOIDPHANTOMS — Portfolio Demonstration

This repository hosts a demonstration copy of the **VoidPhantoms portfolio homepage**. The homepage's visual design, sections, colour system, typography, motion, interactive Three.js hero, public GitHub metrics, project cards, navigation and responsive layout are copied from the source portfolio.

**The source repository is not modified by this project.** This copy intentionally excludes the Mr Void / Cloudflare AI assistant panel, its client script and its styles. The homepage remains a front-end demonstration; its public statistics are retrieved from GitHub's public API. Links to the portfolio's separate games and tools continue to open their original published pages.

## Live pages

- Portfolio demonstration: https://voidphantoms.github.io/TestProject/
- Celestial Archive creative project: https://voidphantoms.github.io/TestProject/celestial-archive.html

## Homepage structure

- `index.html` — copied portfolio homepage, with the assistant removed.
- `styles.css`, `prime.css`, `cosmic-bg.css`, `motion.css`, `offline-arcade-link.css`, `brand-identity.css` — original visual system.
- `app.js`, `prime.js`, `cosmic-bg.js`, `motion.js` — original homepage interactions and animation.
- `assets/` — homepage logo and project preview images.
- `arcade-offline.html`, `offline-arcade-register.js`, `offline-arcade-sw.js` — self-contained offline arcade entry and fallback.
- `celestial-archive.html`, `src/`, `assets/site-loader.*` — the earlier Celestial Archive canvas film and its loading animation.

The original homepage uses Three.js from jsDelivr and Google Fonts. The public GitHub metrics and repository summaries are fetched at runtime from GitHub's public API. Those external services need a network connection; the main page structure and local styling do not.

## Celestial Archive renderer

The Celestial Archive remains available as a separate page so the previous TestProject work is retained. Its source film is generated deterministically with NumPy/OpenCV and encoded by FFmpeg. The browser preview is rebuilt from `celestial-archive.html` and `src/scene.js` by `scripts/build_preview.py`; the supplied loader clip is embedded into the standalone preview.

Install dependencies and render the master film:

```bash
python -m pip install -r requirements.txt
python scripts/render.py
python scripts/build_preview.py
python -m unittest discover -s tests -v
```

GitHub Actions runs the render and test suite on pushes to `main`, checks all browser JavaScript for syntax errors, and publishes the generated MP4, poster and standalone preview as a workflow artifact.

## Rights and provenance

The homepage is a demonstration copy of the VoidPhantoms source portfolio. Its design, source files and media remain the property of their respective rights holders. The separately adapted Offline Arcade component retains its upstream attribution and licence in `OFFLINE_ARCADE_LICENSE.txt`. The Celestial Archive artwork and rendering code remain part of this repository's original project.
