import re
import sys
from pathlib import Path
from xml.dom import minidom

ROOT = Path(__file__).resolve().parent.parent
bad = 0
for path in ROOT.rglob("*"):
    if not path.is_file() or ".git" in path.parts or "vendor" in path.parts or path.suffix in {".jar", ".ttf", ".png", ".zip", ".svg"}:
        continue
    text = path.read_text(encoding="utf-8", errors="ignore")
    rel = str(path.relative_to(ROOT))
    if path.suffix == ".xml":
        try:
            minidom.parseString(text.encode("utf-8"))
        except Exception as error:
            print("XML error " + rel + ": " + str(error))
            bad += 1
        if "<!--" in text:
            print("comment in " + rel)
            bad += 1
    if path.suffix in {".kt", ".kts", ".js", ".css"}:
        stripped = re.sub(r"(['\"`])(?:\\.|(?!\1).)*\1", "", text)
        if re.search(r"(^|\s)//", stripped) or "/*" in stripped:
            print("comment in " + rel)
            bad += 1
    if path.suffix in {".yml", ".yaml", ".sh", ".py"}:
        for number, line in enumerate(text.splitlines(), 1):
            if line.lstrip().startswith("#") and not line.startswith("#!"):
                print("comment in " + rel + ":" + str(number))
                bad += 1
sys.exit(1 if bad else 0)
