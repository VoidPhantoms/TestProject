#!/usr/bin/env python3
"""Build a self-contained HTML preview from index.html and src/scene.js."""
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "celestial-archive.html").read_text(encoding="utf-8")
script = (ROOT / "src" / "scene.js").read_text(encoding="utf-8")
loader = (ROOT / "src" / "site-loader.js").read_text(encoding="utf-8")
video = base64.b64encode((ROOT / "assets" / "site-loader.webm").read_bytes()).decode("ascii")
poster = base64.b64encode((ROOT / "assets" / "site-loader-poster.webp").read_bytes()).decode("ascii")
needle = '<script src="src/scene.js"></script>'
loader_needle = '<script src="src/site-loader.js"></script>'
if html.count(needle) != 1 or html.count(loader_needle) != 1:
    raise SystemExit("Expected exactly one scene and site-loader script tag in index.html")
output = html.replace(needle, "<script>\n" + script + "\n</script>")
output = output.replace(loader_needle, "<script>\n" + loader + "\n</script>")
output = output.replace('src="assets/site-loader.webm"', 'src="data:video/webm;base64,' + video + '"')
output = output.replace('poster="assets/site-loader-poster.webp"', 'poster="data:image/webp;base64,' + poster + '"')
if 'assets/site-loader.webm' in output or 'assets/site-loader-poster.webp' in output:
    raise SystemExit("Preview media was not embedded")
(ROOT / "preview.html").write_text(output, encoding="utf-8")
print("Built preview.html (self-contained)")
