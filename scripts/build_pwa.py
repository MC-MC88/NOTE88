import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WWW = ROOT / "app" / "src" / "main" / "assets" / "www"
FONTS = ROOT / "app" / "src" / "main" / "assets" / "fonts"
BRAND = ROOT / "branding"
SITE = ROOT / "site"
OUT = SITE / "app"

HEAD_TAGS = (
    '<link rel="manifest" href="manifest.webmanifest">\n'
    '<link rel="icon" type="image/png" href="icons/favicon-32.png">\n'
    '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
    '<meta name="mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-title" content="NOTE88">\n'
    '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n'
)

SERVICE_WORKER = """const CACHE = 'note88-pwa-__HASH__';
const FILES = __FILES__;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      Promise.all(FILES.map(file => cache.add(new URL(file, self.location).href).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE && key.indexOf('note88-pwa-') === 0).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => {
        if (request.mode === 'navigate') return caches.match(new URL('./index.html', self.location).href);
        return Response.error();
      });
    })
  );
});
"""


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(WWW, OUT)

    site_fonts = SITE / "fonts"
    if site_fonts.exists():
        shutil.rmtree(site_fonts)
    if FONTS.exists():
        shutil.copytree(FONTS, site_fonts, ignore=shutil.ignore_patterns(".gitkeep"))

    icons = OUT / "icons"
    icons.mkdir()
    for name in ("icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon-32.png"):
        shutil.copy(BRAND / name, icons / name)

    index = OUT / "index.html"
    html = index.read_text(encoding="utf-8")
    html = html.replace("</head>", HEAD_TAGS + "</head>", 1)
    index.write_text(html, encoding="utf-8")

    manifest = {
        "name": "NOTE88",
        "short_name": "NOTE88",
        "description": "Notes, tasks and PDFs, one calm app.",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "orientation": "any",
        "background_color": "#2B1B0E",
        "theme_color": "#E9D7AC",
        "categories": ["productivity", "utilities"],
        "icons": [
            {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
        "shortcuts": [
            {"name": "New note", "url": "./?route=new_note", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
            {"name": "New task", "url": "./?route=add_task", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
        ],
    }
    (OUT / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    files = ["./"]
    digest = hashlib.sha256()
    for path in sorted(OUT.rglob("*")):
        if path.is_file() and path.name != "sw.js":
            files.append("./" + path.relative_to(OUT).as_posix())
            digest.update(path.read_bytes())
    if site_fonts.exists():
        for path in sorted(site_fonts.rglob("*.ttf")):
            files.append("../fonts/" + path.name)
            digest.update(path.read_bytes())

    worker = SERVICE_WORKER.replace("__HASH__", digest.hexdigest()[:12]).replace("__FILES__", json.dumps(files))
    (OUT / "sw.js").write_text(worker, encoding="utf-8")
    print("PWA built with " + str(len(files)) + " cached files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
