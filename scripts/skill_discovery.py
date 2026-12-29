"""Build the current and legacy Vercel skills discovery indexes for lung.work."""
import hashlib
import json
from pathlib import Path
import re
import sys

source = Path(__file__).resolve().parents[1] / "skills/breathing-exercises/SKILL.md"
public = Path(sys.argv[1])
data = source.read_bytes()
front = re.match(r"^---\r?\n(.*?)\r?\n---(?:\r?\n|$)", data.decode("utf-8"), re.S)
if not front:
    raise SystemExit(f"Missing frontmatter in {source}")

# The repository's standalone skill uses single-line frontmatter values.
meta = {}
for key, value in re.findall(r"^(name|description):[ \t]*(.+)$", front[1], re.M):
    value = value.strip()
    if value.startswith('"'):
        value = json.loads(value)
    elif value.startswith("'") and value.endswith("'"):
        value = value[1:-1].replace("''", "'")
    meta[key] = value
description = meta.get("description", "")
if meta.get("name") != source.parent.name or not 1 <= len(description) <= 1024 or description[0] in ">|":
    raise SystemExit(f"Expected name breathing-exercises and a single-line description in {source}")


def publish(prefix, index):
    root = public / ".well-known" / prefix
    path = root / source.parent.name / source.name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    (root / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")


# https://github.com/cloudflare/agent-skills-discovery-rfc#discovery-index
publish("agent-skills", {
    "$schema": "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    "skills": [{**meta, "type": "skill-md", "url": f"/.well-known/agent-skills/{source.parent.name}/SKILL.md",
                "digest": "sha256:" + hashlib.sha256(data).hexdigest()}],
})
# https://github.com/vercel-labs/skills/blob/main/src/sources/wellknown.ts
publish("skills", {"skills": [{**meta, "files": ["SKILL.md"]}]})
