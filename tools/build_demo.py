#!/usr/bin/env python3
"""Build a single-file Homeroom demo that runs in any browser with no server.

  python3 tools/build_demo.py        # writes dist/homeroom.html

The page, styles and script from app/ are inlined into one HTML file. Without the
local helper (server.py) Homeroom saves to the browser's own storage and starts
with example data. Linking files from the Mac and cover pictures are turned off.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "app")
OUT = os.path.join(ROOT, "dist", "homeroom.html")


def read(name):
    with open(os.path.join(APP, name), encoding="utf-8") as f:
        return f.read()


html, css, js = read("index.html"), read("styles.css"), read("app.js")
for tag, code in (("</style", css), ("</script", js)):
    if tag in code.lower():
        raise SystemExit(f"Can't inline: the code contains {tag}>")

link = '<link rel="stylesheet" href="styles.css">'
script = '<script src="app.js"></script>'
if link not in html or script not in html:
    raise SystemExit("app/index.html changed: update tools/build_demo.py")

html = html.replace(link, "<style>\n" + css + "\n</style>")
html = html.replace("<!--HOMEROOM-->\n", "")
html = html.replace(script, "<script>\n" + js + "\n</script>")

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    f.write(html)
print(f"Wrote {os.path.relpath(OUT, ROOT)} ({len(html.encode()) // 1024} KB)")
