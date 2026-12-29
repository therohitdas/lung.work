"""Optimise only the browser build. Android and local previews stay self-contained."""
import base64
import json
from pathlib import Path
import re
import shutil
import sys

root = Path(sys.argv[1])
play = root/'play'
for name in ('sky','flight','hangar','mill','lake','cherry'):
    shutil.copyfile(root/f'images/{name}.webp', play/f'assets/{name}.webp')
for name in ('game.js','flight.js','style.css'):
    target = play/name
    # Includes the dynamic route filenames in the map picker.
    target.write_text(target.read_text().replace('.png', '.webp'))

# Avoid a large synchronous inline base64 decode on the first frame.
effects = play/'effects.js'
index, payload = effects.read_text().split('const fxData=', 1)
(play/'assets/effects.wav').write_bytes(base64.b64decode(json.loads(payload), validate=True))
effects.write_text(index+'const fxData=null\n')

# Keep dependency order, using one deferred request on high latency connections.
page = play/'index.html'
html = page.read_text()
pattern = r'<script src="([\w-]+\.js)"></script>'
sources = re.findall(pattern, html)
(play/'browser.js').write_text('\n;\n'.join((play/src).read_text() for src in sources))
html = re.sub(pattern, '', html)
page.write_text(html.replace('</head>', '<link rel="preload" href="assets/title.woff2" as="font" type="font/woff2" crossorigin>\n<script defer src="browser.js"></script>\n</head>'))
