"""Диагностика LCP/CLS главной: элемент LCP, источники сдвигов, водопад ресурсов.
Run: python tests/qa-2026-12-27/diag_speed.py [url]
Сервер только 127.0.0.1:8924.
"""
import json
import os
import statistics
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PORT = 8924
BASE = f"http://127.0.0.1:{PORT}"

INIT = """
window.__qa = { lcp: 0, cls: 0, lcpEl: null, shifts: [] };
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if ((e.startTime || 0) >= window.__qa.lcp) {
        window.__qa.lcp = e.startTime || 0;
        window.__qa.lcpEl = {
          tag: e.element ? e.element.tagName : null,
          cls: e.element ? (e.element.className || '') : '',
          id: e.element ? (e.element.id || '') : '',
          url: e.url || '',
          size: e.size || 0,
          startTime: Math.round(e.startTime || 0),
          renderTime: Math.round(e.renderTime || 0),
          loadTime: Math.round(e.loadTime || 0),
        };
      }
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__qa.cls += e.value || 0;
      const src = (e.sources || []).map((s) => ({
        node: s.node ? (s.node.tagName + '.' + (s.node.className || '').toString().slice(0, 60)) : null,
        prev: s.previousRect ? [Math.round(s.previousRect.x), Math.round(s.previousRect.y), Math.round(s.previousRect.width), Math.round(s.previousRect.height)] : null,
        cur: s.currentRect ? [Math.round(s.currentRect.x), Math.round(s.currentRect.y), Math.round(s.currentRect.width), Math.round(s.currentRect.height)] : null,
      }));
      window.__qa.shifts.push({ t: Math.round(e.startTime || 0), v: Number((e.value || 0).toFixed(4)), src });
    }
  }).observe({ type: 'layout-shift', buffered: true });
} catch (e) {}
"""


def run(browser, url):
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
    page.goto(BASE + url, wait_until="load", timeout=60000)
    page.wait_for_timeout(1500)
    data = page.evaluate("""() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const res = performance.getEntriesByType('resource') || [];
      const transfer = res.reduce((s, r) => s + (r.transferSize || 0), 0) + (nav.transferSize || 0);
      const resources = res.map(r => ({
        name: r.name.replace(location.origin, ''),
        start: Math.round(r.startTime),
        dur: Math.round(r.duration),
        end: Math.round(r.responseEnd),
        kb: Number(((r.transferSize || 0) / 1024).toFixed(1)),
        type: r.initiatorType,
        renderBlocking: r.renderBlockingStatus || '',
      })).sort((a, b) => b.end - a.end);
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      return {
        lcp: Math.round(window.__qa.lcp || 0),
        cls: Number((window.__qa.cls || 0).toFixed(4)),
        lcpEl: window.__qa.lcpEl,
        shifts: window.__qa.shifts,
        fcp: fcp ? Math.round(fcp.startTime) : null,
        transfer: Math.round(transfer / 1024),
        dcl: Math.round(nav.domContentLoadedEventEnd || 0),
        load: Math.round(nav.loadEventEnd || 0),
        resources,
      };
    }""")
    ctx.close()
    return data


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else "/"
    server = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(__file__), "serve.py"), str(PORT)],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            runs = [run(browser, url) for _ in range(3)]
            browser.close()
    finally:
        server.terminate(); server.wait()
    med = {
        "lcp": statistics.median([r["lcp"] for r in runs]),
        "cls": round(statistics.median([r["cls"] for r in runs]), 4),
        "fcp": statistics.median([r["fcp"] or 0 for r in runs]),
        "transfer": statistics.median([r["transfer"] for r in runs]),
        "load": statistics.median([r["load"] for r in runs]),
    }
    print("MEDIAN", json.dumps(med))
    print("RUN0", json.dumps({k: v for k, v in runs[0].items() if k != "resources"}, ensure_ascii=False, indent=2))
    print("SLOWEST RESOURCES (run0):")
    for r in runs[0]["resources"][:25]:
        print(f"  end={r['end']:>5} start={r['start']:>5} dur={r['dur']:>4} {r['kb']:>6} KB {r['renderBlocking']:<8} {r['type']:<12} {r['name']}")
    out = os.path.join(ROOT, "docs", "qa-2026-12-27", "speed-diag.json")
    json.dump({"url": url, "median": med, "runs": runs}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("saved", out)


if __name__ == "__main__":
    main()
