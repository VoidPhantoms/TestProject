# VOIDPHANTOMS — Celestial Archive

A reproducible, code-driven fantasy transformation film. A midnight-indigo book opens on a stone plinth; its luminous point field settles into a leafy tower with a lantern pavilion, a descending golden helix, and floating lanterns.

This is original procedural artwork, not a slideshow or a sequence of generated stills. NumPy constructs the seeded point distributions, OpenCV draws the particle fields and architecture, and FFmpeg encodes the deterministic 30 fps master. A browser-based Canvas preview is included for seed exploration and playback.

## Preview

Open `index.html` in a modern browser, or use the self-contained `preview.html` file. The page begins with the uploaded isometric-room animation on a black stage. The committed lightweight VP9 loader is 192 × 192 at 24 fps (75 frames, about 3.125 seconds) with its source audio removed; it is displayed at native size to avoid upscaling. This is a web-optimized frame-rate conversion of the supplied 60 fps source, so it preserves the same visual sequence and timing but not every original source frame. The animation repeats while the Canvas scene initializes, then completes its current pass and fades away. Use **Preview site loading animation** in the control panel to replay it. Reduced-motion preferences skip the animated overlay; the static poster remains available if video playback fails. Rebuild the standalone preview after changing either browser script or loader media with `python scripts/build_preview.py`; it embeds the video as a data URL. Use the Previous / Next buttons or enter a seed to generate a different, reproducible arrangement. The browser preview is intentionally silent; the offline master renderer creates the accompanying stereo ambient score.

## Render the master MP4

Requirements:
- Python 3.10 or newer
- FFmpeg and FFprobe with H.264 (`libx264`) and AAC encoders
- Python packages from `requirements.txt`

```bash
python -m pip install -r requirements.txt
python scripts/render.py
```

Output: `dist/celestial-archive.mp4` — 1080 × 1384, 30 fps, 13.6 seconds, H.264 video and 48 kHz stereo AAC audio. The renderer writes `dist/poster.jpg` and the procedural audio intermediate `dist/ambient.wav` as well.

Choose a different seed, output location, or encoder quality:

```bash
python scripts/render.py --seed 20261229 --output dist/alternate.mp4 --crf 15 --preset medium
```

Lower CRF values preserve more detail at the cost of a larger file. `--preset slow` may improve compression efficiency; `--preset faster` trades some compression efficiency for speed.

## GitHub Actions

Pushing to `main` runs `.github/workflows/render.yml`. The workflow installs the renderer dependencies, regenerates the MP4, runs the test suite, and uploads the MP4 and poster as the `celestial-archive-video` workflow artifact (30-day retention). You can also run it manually from the repository's Actions tab.

## Project map

```text
index.html                    Responsive preview and accessible seed/playback controls
preview.html                  Single-file version of the interactive preview
src/scene.js                  Seeded Canvas preview scene and controls
scripts/render.py             Offline NumPy/OpenCV master renderer + FFmpeg validation
scripts/make_audio.py         Original procedural stereo ambient soundtrack
scripts/build_preview.py      Builds the self-contained preview.html file
assets/site-loader.webm       Optimized silent copy of the supplied loading video
assets/site-loader-poster.webp Matching first-frame loading poster
ART_DIRECTION.md              Algorithmic philosophy and conceptual seed
tests/test_project.py          Reproducibility, source integrity and MP4 verification
.github/workflows/render.yml   Automated render, tests and downloadable video artifact
```

## Technical and creative notes

- Seeded random generators make the same seed reproduce the same frame composition.
- The scene is built from mathematical surfaces, particle samples, architectural outlines, foliage, light fields and frame-timed transforms.
- The generated master follows the film's portrait framing (approximately 0.781 aspect ratio).
- The score is synthesized from oscillators, envelopes, filtered noise and bell partials; it contains no sampled commercial track.
- The site loader uses the user-supplied isometric-room clip, optimized for web playback; the Celestial Archive film itself remains procedurally rendered.

## Rights

Original project code, soundtrack and generated video: © 2026 VoidPhantoms. All rights reserved unless the repository owner adds a separate license.
