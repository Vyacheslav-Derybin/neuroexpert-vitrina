"""SEO и скорость (упрощённо) для QA 27.12.2026.
Run: python tests/qa-2026-12-27/seo_speed.py
Пишет docs/qa-2026-12-27/seo.json и speed.json. Сервер только 127.0.0.1:8924.
"""
import json
import os
import re
import statistics
import subprocess
import sys
import time
import urllib.request
from html.parser import HTMLParser
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "qa-2026-12-27")
PORT = 8924
BASE = f"http://127.0.0.1:{PORT}"
SITE = "https://ai-deryabin.ru"


class PageMeta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.title = ""
        self.canonical = ""
        self.description = ""
        self.robots = ""
        self.links = []
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1":
            self.h1 += 1
        elif tag == "title":
            self._in_title = True
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href", "")
        elif tag == "meta":
            n = (a.get("name") or "").lower()
            if n == "description":
                self.description = a.get("content", "")
            if n == "robots":
                self.robots = a.get("content", "")
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


def fetch(path):
    url = BASE + path
    with urllib.request.urlopen(url, timeout=10) as r:
        return r.status, r.read().decode("utf-8", "replace")


def check_url(path):
    try:
        status, html = fetch(path)
    except Exception as e:
        return {"path": path, "status": 0, "error": str(e)}
    p = PageMeta()
    p.feed(html)
    return {
        "path": path,
        "status": status,
        "h1": p.h1,
        "title": p.title.strip(),
        "description": bool(p.description.strip()),
        "canonical": p.canonical,
        "canonical_ok": p.canonical == SITE + path or (path == "/" and p.canonical == SITE + "/"),
        "robots": p.robots or "",
        "html_bytes": len(html.encode("utf-8")),
    }


def seo_audit():
    sitemap = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sitemap)
    results = []
    for loc in locs:
        path = loc.replace(SITE, "") or "/"
        r = check_url(path)
        r["sitemap"] = True
        results.append(r)
    extras = ["/status/", "/privacy.html", "/terms.html", "/try/", "/showcase/", "/blog/", "/contacts/"]
    seen = {r["path"] for r in results}
    for path in extras:
        if path not in seen:
            r = check_url(path)
            r["sitemap"] = False
            results.append(r)
    issues = []
    for r in results:
        if r.get("status") != 200:
            issues.append({"path": r["path"], "issue": "status", "value": r.get("status")})
        if r.get("h1") != 1:
            issues.append({"path": r["path"], "issue": "h1", "value": r.get("h1")})
        if not r.get("description"):
            issues.append({"path": r["path"], "issue": "no_description"})
        if not r.get("canonical_ok"):
            issues.append({"path": r["path"], "issue": "canonical", "value": r.get("canonical")})
        if "noindex" in (r.get("robots") or "").lower() and r.get("sitemap"):
            issues.append({"path": r["path"], "issue": "noindex_in_sitemap"})
    robots = open(os.path.join(ROOT, "robots.txt"), encoding="utf-8").read()
    robots_info = {
        "has_sitemap": "Sitemap:" in robots,
        "sitemap_line": next((l for l in robots.splitlines() if l.lower().startswith("sitemap:")), ""),
        "disallow_count": robots.lower().count("disallow:"),
    }
    # internal links on home
    _, home = fetch("/")
    p = PageMeta(); p.feed(home)
    internal = sorted({h.split("#")[0] for h in p.links if h.startswith("/") and not h.startswith("//") and h.split("#")[0]})
    broken = []
    for path in internal:
        if path.startswith("/assets/") or path.endswith((".css", ".js", ".png", ".webp", ".svg", ".ico", ".jpg", ".mp4", ".woff2")):
            continue
        try:
            status, _ = fetch(path)
            if status != 200:
                broken.append([path, status])
        except Exception as e:
            broken.append([path, str(e)])
    report = {
        "date": "2026-12-27",
        "sitemap_urls": len(locs),
        "checked": len(results),
        "issues": issues,
        "robots": robots_info,
        "home_internal_links_checked": len(internal),
        "home_internal_broken": broken,
    }
    json.dump(report, open(os.path.join(OUT, "seo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return report


INIT = """
window.__qa = { lcp: 0, cls: 0 };
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__qa.lcp = Math.max(window.__qa.lcp, e.startTime || 0);
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__qa.cls += e.value || 0;
  }).observe({ type: 'layout-shift', buffered: true });
} catch (e) {}
"""


def speed_run(browser, url):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    page = ctx.new_page()
    page.add_init_script(INIT)
    cdp = ctx.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {
        "offline": False, "latency": 150,
        "downloadThroughput": int(1.6 * 1024 * 1024 / 8),
        "uploadThroughput": int(0.75 * 1024 * 1024 / 8),
        "connectionType": "cellular3g",
    })
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    t0 = time.time()
    page.goto(BASE + url, wait_until="load", timeout=60000)
    load_ms = round((time.time() - t0) * 1000)
    page.wait_for_timeout(1200)
    data = page.evaluate("""() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const res = performance.getEntriesByType('resource') || [];
      const transfer = res.reduce((s, r) => s + (r.transferSize || 0), 0) + (nav.transferSize || 0);
      return {
        lcp: Math.round(window.__qa.lcp || 0),
        cls: Number((window.__qa.cls || 0).toFixed(4)),
        transfer: Math.round(transfer / 1024),
        dcl: Math.round(nav.domContentLoadedEventEnd || 0),
        load: Math.round(nav.loadEventEnd || 0)
      };
    }""")
    data["wall_load_ms"] = load_ms
    ctx.close()
    return data


def speed_audit():
    server = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(__file__), "serve.py"), str(PORT)],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            runs = [speed_run(browser, "/") for _ in range(3)]
            browser.close()
    finally:
        server.terminate(); server.wait()
    med = {k: round(statistics.median([r[k] for r in runs]), 2) for k in ("lcp", "cls", "transfer", "load", "wall_load_ms")}
    result = {
        "date": "2026-12-27",
        "profile": "390x844, холодный кеш на каждый прогон, latency 150ms, 1.6 Mbit/s, CPU x4, Chromium headless",
        "runs": runs,
        "median": med,
        "targets": {"lcp_ms": 2500, "cls": 0.1, "transfer_kb": 1200},
        "pass": {"lcp": med["lcp"] <= 2500, "cls": med["cls"] <= 0.1, "transfer": med["transfer"] <= 1200},
    }
    json.dump(result, open(os.path.join(OUT, "speed.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return result


if __name__ == "__main__":
    server = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(__file__), "serve.py"), str(PORT)],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        seo = seo_audit()
        print(json.dumps(seo, ensure_ascii=False, indent=2)[:2000])
    finally:
        server.terminate(); server.wait()
    sp = speed_audit()
    print(json.dumps(sp, ensure_ascii=False, indent=2))
