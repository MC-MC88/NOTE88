import re
import sys
import time
import urllib.request
from pathlib import Path

UA = "Mozilla/5.0 (Linux; U; Android 4.0.3; ko-kr; LG-L160L Build/IML74K) AppleWebkit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30"
TARGET = Path(__file__).resolve().parent.parent / "app" / "src" / "main" / "assets" / "fonts"

FAMILIES = [
    ("UnifrakturMaguntia", "UnifrakturMaguntia", "unifrakturmaguntia"),
    ("UnifrakturCook", "UnifrakturCook:wght@700", "unifrakturcook"),
    ("Pirata One", "Pirata+One", "pirataone"),
    ("Grenze Gotisch", "Grenze+Gotisch:wght@400", "grenzegotisch"),
    ("MedievalSharp", "MedievalSharp", "medievalsharp"),
    ("Cinzel Decorative", "Cinzel+Decorative:wght@400;700", "cinzeldecorative"),
    ("IM Fell English", "IM+Fell+English:ital@0;1", "imfellenglish"),
    ("Amiri", "Amiri:ital,wght@0,400;0,700", "amiri"),
    ("Cairo", "Cairo:wght@400;600;700", "cairo"),
]


def fetch(url, attempts=4):
    last = None
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except Exception as error:
            last = error
            time.sleep(2 * (attempt + 1))
    raise last


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    failures = 0
    for name, spec, slug in FAMILIES:
        try:
            css = fetch("https://fonts.googleapis.com/css2?family=" + spec + "&display=swap").decode("utf-8")
        except Exception as error:
            print("skip " + name + ": " + str(error))
            failures += 1
            continue
        for block in re.findall(r"@font-face\s*\{(.*?)\}", css, re.S):
            url = re.search(r"url\(([^)]+)\)", block)
            if not url:
                continue
            weight = re.search(r"font-weight:\s*(\d+)", block)
            style = re.search(r"font-style:\s*(\w+)", block)
            suffix = "-" + (weight.group(1) if weight else "400")
            if style and style.group(1) == "italic":
                suffix += "-italic"
            out = TARGET / (slug + suffix + ".ttf")
            if out.exists() and out.stat().st_size > 1000:
                continue
            try:
                out.write_bytes(fetch(url.group(1).strip("'\"")))
                print("ok " + out.name)
            except Exception as error:
                print("skip " + out.name + ": " + str(error))
                failures += 1
    present = [f for f in TARGET.glob("*.ttf") if f.stat().st_size > 1000]
    print("fonts present: " + str(len(present)))
    print("done with " + str(failures) + " failure(s)")
    if not present:
        print("no fonts could be downloaded; check the network or commit the fonts into app/src/main/assets/fonts")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
