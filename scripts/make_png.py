import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
LOGO = (ROOT / "branding" / "logo.svg").read_text(encoding="utf-8")
INNER = re.search(r'aria-label="NOTE88 logo">(.*)</svg>', LOGO, re.S).group(1)
BG = '<rect width="512" height="512" fill="#2B1B0E"/>'
SQUARE = INNER.replace('rx="112"', 'rx="0"')


def wrap(body, size):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="%d" height="%d">%s</svg>'
        % (size, size, body)
    )


def render(page, svg, out, width, height, background="transparent"):
    html = (
        "<html><body style='margin:0;background:%s;width:%dpx;height:%dpx'>%s</body></html>"
        % (background, width, height, svg)
    )
    page.set_viewport_size({"width": width, "height": height})
    page.set_content(html)
    page.wait_for_timeout(150)
    page.screenshot(path=str(out), omit_background=background == "transparent")


def render_file(page, path, out, width, height, background="#E6D2A2"):
    html = (
        "<html><body style='margin:0;background:%s;display:grid;place-items:center;width:%dpx;height:%dpx'>"
        "<img src='file://%s' style='max-width:100%%;max-height:100%%'></body></html>"
        % (background, width, height, path)
    )
    holder = Path(out).with_suffix(".tmp.html")
    holder.write_text(html, encoding="utf-8")
    page.set_viewport_size({"width": width, "height": height})
    page.goto("file://" + str(holder))
    page.wait_for_timeout(300)
    page.screenshot(path=str(out))
    holder.unlink()


def main():
    brand = ROOT / "branding"
    assets = ROOT / "assets"
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        for size, name in ((192, "icon-192.png"), (512, "icon-512.png"), (1024, "logo-1024.png")):
            render(page, wrap(INNER, size), brand / name, size, size)
        render(page, wrap(BG + '<g transform="translate(77 77) scale(0.7)">' + SQUARE + "</g>", 512), brand / "icon-maskable-512.png", 512, 512, "#2B1B0E")
        render(page, wrap(SQUARE, 180), brand / "apple-touch-icon.png", 180, 180, "#2B1B0E")
        render(page, wrap(INNER, 32), brand / "favicon-32.png", 32, 32)
        for name, width, height in (
            ("banner", 1200, 420),
            ("features", 840, 340),
            ("widgets", 900, 290),
            ("themes", 880, 330),
            ("views", 720, 450),
            ("languages", 760, 200),
        ):
            render_file(page, str(assets / (name + ".svg")), assets / (name + ".png"), width, height)
        render_file(page, str(assets / "banner.svg"), ROOT / "site" / "assets" / "og.png", 1200, 630)
        browser.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
