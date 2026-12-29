"""Standalone Markdown entry points plus the installable agent package."""
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(sys.argv[1])
skill = Path('skills/breathing-exercises/SKILL.md')
for name in ['skills.md','SKILL.md','skill.md']:
    (root/name).write_bytes(skill.read_bytes())
with ZipFile(root/'breathing-exercises.zip','w',compression=ZIP_DEFLATED) as archive:
    archive.write(skill, skill.relative_to('skills'))
# Keep the public agent reference and the installed skill in sync.
body = skill.read_text().split('\n---\n', 1)[1].lstrip()
(root/'llms.txt').write_text(body + """
## Agent resources

- [Quick-link skill](https://lung.work/skills.md)
- [Installation and preset screenshots](https://lung.work/agents/)
- [How to play](https://lung.work/)
- [Local saves and privacy](https://lung.work/privacy/)
- [Personal use licence](https://lung.work/eula/)
- [Code](https://github.com/therohitdas/lung.work)
""")
