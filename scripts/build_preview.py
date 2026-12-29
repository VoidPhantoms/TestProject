#!/usr/bin/env python3
"""Build a self-contained HTML preview from index.html and src/scene.js."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
script = (ROOT / "src" / "scene.js").read_text(encoding="utf-8")
needle = '<script src="src/scene.js"></script>'
if html.count(needle) != 1:
    raise SystemExit("Expected exactly one scene script tag in index.html")
output = html.replace(needle, "<script>\n" + script + "\n</script>")
(ROOT / "preview.html").write_text(output, encoding="utf-8")
print("Built preview.html (self-contained)")
