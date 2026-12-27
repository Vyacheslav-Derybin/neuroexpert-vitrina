"""Снимки главной для QA 27.12.2026: до/после.

Run: python tests/qa-2026-12-27/capture.py before|after
Starts its own local server on 127.0.0.1:8922 (headless Chromium).
"""
import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "qa-2026-12-27", "shots")
PORT = 8922
BASE = f"http://127.0.0.1:{PORT}"


def run():
    tag = sys.argv[1] if len(sys.argv) > 1 else "before"
    os.makedirs(OUT, exist_ok=True)
    server = subprocess.Popen(
        [sys.executable, os.path.join(os.path.dirname(__file__), "serve.py"), str(PORT)],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(1.0)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for w, h, suffix in ((1360, 909, "1360"), (390, 844, "390")):
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                page = ctx.new_page()
                page.goto(BASE + "/", wait_until="networkidle")
                page.wait_for_timeout(1200)
                page.screenshot(path=os.path.join(OUT, f"{tag}-home-{suffix}.png"))
                for sel, name in (
                    (".fin-carousel", "carousel"),
                    ("#prices", "prices"),
                    ("#reviews .fin-trust", "reviews"),
                    ("#quick-audit", "audit"),
                    ("#contacts .fin-contact", "contacts"),
                ):
                    loc = page.locator(sel)
                    if loc.count():
                        loc.first.scroll_into_view_if_needed()
                        page.wait_for_timeout(300)
                        loc.first.screenshot(path=os.path.join(OUT, f"{tag}-{name}-{suffix}.png"))
                ctx.close()
            browser.close()
    finally:
        server.terminate()
        server.wait()


if __name__ == "__main__":
    run()
