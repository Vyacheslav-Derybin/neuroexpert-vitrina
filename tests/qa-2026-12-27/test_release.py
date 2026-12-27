"""Reproducible QA tests for branch qa/2026-12-27-release.

Run: python tests/qa-2026-12-27/test_release.py
Starts its own local server on 127.0.0.1:8921 and uses headless Chromium.
Never sends a lead to production: /api/lead and /api/status are mocked.
"""
import json
import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PORT = 8921
BASE = f"http://127.0.0.1:{PORT}"
results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(detail)) if detail and not cond else ""))


def mock_lead(page, responder):
    calls = []

    def handler(route):
        req = route.request
        calls.append({
            "key": req.headers.get("idempotency-key"),
            "body": json.loads(req.post_data or "{}"),
        })
        status, body = responder(len(calls), calls[-1])
        route.fulfill(status=status, content_type="application/json", body=json.dumps(body))

    page.route("**/api/lead", handler)
    return calls


def fill_lead(page, name="Тест", contact="@qa_tester", desc="Нужна автоматизация заявок"):
    page.fill("#lead-name", name)
    page.fill("#lead-contact", contact)
    page.fill("#lead-description", desc)


def run():
    server = subprocess.Popen(
        [sys.executable, os.path.join(os.path.dirname(__file__), "serve.py"), str(PORT)],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(1.0)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # ---- T1: form, receipt, new lead, double click (A1/B) ----
            ctx = browser.new_context(viewport={"width": 1360, "height": 909})
            page = ctx.new_page()
            state = {"n": 0}

            def slow_ok(n, call):
                time.sleep(0.6)
                state["n"] += 1
                return 200, {"ok": True, "id": "qa2712a1b2"}

            calls = mock_lead(page, slow_ok)
            page.goto(BASE + "/contacts/?package=start&sector=construction#lead", wait_until="networkidle")
            page.wait_for_timeout(500)
            check("B1 package from query is shown in summary", "«Старт»" in page.inner_text("[data-lead-summary]"))

            fill_lead(page)
            # submit without consent must not send
            page.click("form[data-lead-form] button[type=submit]")
            page.wait_for_timeout(300)
            check("B2 no consent blocks submit", len(calls) == 0 and not page.is_hidden("#lead-consent-err"))

            page.check("#lead-consent")
            btn = page.locator("form[data-lead-form] button[type=submit]")
            # double click on a border: one logical send = one request
            btn.dblclick()
            page.wait_for_timeout(1200)
            check("A1 double click sends one request", len(calls) == 1, len(calls))
            msg = page.inner_text("#lead-result")
            check("A1 ticket number shown after save", "qa2712a1b2" in msg, msg)
            check("A1 submit hidden after confirmation", page.locator("form[data-lead-form] button[type=submit]").is_hidden())
            first_key = calls[0]["key"]
            check("A1 idempotency key sent", bool(first_key) and len(first_key) >= 8)

            # reload keeps receipt with number
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(400)
            check("B3 receipt survives reload", "qa2712a1b2" in page.inner_text("#lead-result"))

            # new lead clears selection, consent and text
            page.click("[data-lead-new]")
            page.wait_for_timeout(200)
            check("B4 new lead clears consent", not page.is_checked("#lead-consent"))
            check("B5 new lead clears description", page.input_value("#lead-description") == "")
            check("B6 new lead shows submit again", page.locator("form[data-lead-form] button[type=submit]").is_visible())

            # editing text after a sent lead restores form and creates a new idempotency key
            state["n"] = 0
            fill_lead(page, name="Второй", desc="Первая заявка")
            page.check("#lead-consent")
            page.click("form[data-lead-form] button[type=submit]")
            page.wait_for_timeout(1200)
            sent_key = calls[-1]["key"]
            page.fill("#lead-description", "Новая задача после правки")
            page.wait_for_timeout(200)
            check("B7 edit after send unlocks new draft", page.locator("form[data-lead-form] button[type=submit]").is_visible())
            page.click("form[data-lead-form] button[type=submit]")
            page.wait_for_timeout(1200)
            check("B8 new edit uses new request key", len(calls) == 3 and calls[-1]["key"] != sent_key, [c["key"] for c in calls])
            ctx.close()

            # ---- T2: 429 and retry keeps the same key (A1) ----
            ctx = browser.new_context(viewport={"width": 1360, "height": 909})
            page = ctx.new_page()

            def limit_then_ok(n, call):
                if n == 1:
                    return 429, {"ok": False, "error": "limit"}
                return 200, {"ok": True, "id": "qa2712retry"}

            calls2 = mock_lead(page, limit_then_ok)
            page.goto(BASE + "/contacts/", wait_until="networkidle")
            page.wait_for_timeout(300)
            fill_lead(page)
            page.check("#lead-consent")
            page.click("form[data-lead-form] button[type=submit]")
            page.wait_for_timeout(600)
            m = page.inner_text("#lead-result")
            check("A1 429 explained to user", "Слишком много заявок" in m, m)
            page.click("form[data-lead-form] button[type=submit]")
            page.wait_for_timeout(600)
            check("A1 retry reuses same idempotency key", len(calls2) == 2 and calls2[0]["key"] == calls2[1]["key"], calls2)
            check("A1 retry succeeds and shows ticket", "qa2712retry" in page.inner_text("#lead-result"))
            ctx.close()

            # ---- T3: conflict names the product, not "пример" (B) ----
            ctx = browser.new_context(viewport={"width": 1360, "height": 909})
            page = ctx.new_page()
            page.goto(BASE + "/contacts/", wait_until="networkidle")
            page.evaluate("""() => {
              sessionStorage.setItem('dy_lead_draft_v2', JSON.stringify({
                v:2, id:'d1', entry:'card:services|interfaces', card:{sector:'services',service:'interfaces',sectorTitle:'Услуги',serviceTitle:'Интерфейсы',task:'Задача'},
                text:{value:'Мой ручной текст задачи', manual:true}, updatedAt: Date.now()
              }));
            }""")
            page.goto(BASE + "/contacts/?task=01-orders-hub", wait_until="networkidle")
            page.wait_for_timeout(400)
            conflict_text = page.inner_text("[data-lead-conflict]") if page.is_visible("[data-lead-conflict]") else ""
            check("B9 conflict dialog appears for manual draft", bool(conflict_text.strip()))
            check("B10 conflict names the product, not 'пример'", "пример" not in conflict_text.lower() and "заявк" in conflict_text.lower(), conflict_text)
            ctx.close()

            # ---- T4: status pluralization (A2) ----
            ctx = browser.new_context(viewport={"width": 1360, "height": 909})
            page = ctx.new_page()
            payload = {
                "ok": True, "overall": "warn", "stale": False,
                "generated_at": "2026-12-27T09:00:00Z", "served_at": "2026-12-27T09:05:00Z",
                "summary": {"routes_total": 2, "routes_ok": 1, "failed": 1, "avg_ms": 412},
                "checks": [
                    {"name": "home", "ok": True, "ms": 300, "status": 200},
                    {"name": "tools", "ok": False, "ms": 900, "status": 502},
                ],
                "worker": {"version": "test"}, "visits": None, "leads": None, "errors": None,
                "traffic": None, "seo": None, "incidents": [], "uptime": None,
            }
            page.route("**/api/status", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps(payload)))
            page.goto(BASE + "/status/", wait_until="networkidle")
            page.wait_for_timeout(800)
            sub = page.inner_text("#st-routes-sub")
            summary = page.inner_text("#st-routes-summary")
            check("A2 '1 не отвечает' grammar fixed", sub.strip() == "1 не отвечает", sub)
            check("A2 routes summary readable", "1 из 2" in summary, summary)
            ctx.close()

            # ---- T5: F1 hero gap at 1360x909 ----
            ctx = browser.new_context(viewport={"width": 1360, "height": 909})
            page = ctx.new_page()
            page.goto(BASE + "/", wait_until="networkidle")
            page.wait_for_timeout(1200)
            gap = page.evaluate("""() => {
              const h = document.querySelector('.site-head').getBoundingClientRect();
              const t = document.getElementById('fin-title').getBoundingClientRect();
              return Math.round(t.top - h.bottom);
            }""")
            check("F1 hero top gap 48-80px at 1360x909", 48 <= gap <= 80, f"{gap}px")
            # ---- T6: carousel interactions (D) ----
            active_before = page.evaluate("document.querySelector('.fin-slide.is-active')?.dataset.service")
            page.hover(".fin-viewport")
            page.wait_for_timeout(400)
            box = page.locator(".fin-slide").nth(1).bounding_box()
            if box:
                page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            page.wait_for_timeout(900)
            active_after = page.evaluate("document.querySelector('.fin-slide.is-active')?.dataset.service")
            check("D1 side card click makes it active", active_before != active_after, f"{active_before} -> {active_after}")
            links_tabbable = page.evaluate("""() => [...document.querySelectorAll('.fin-slide')].map(s => [...s.querySelectorAll('a')].some(a => a.tabIndex === 0))""")
            check("D2 only active slide links are tabbable", sum(1 for x in links_tabbable if x) == 1, links_tabbable)
            page.click("[data-pause]")
            page.wait_for_timeout(200)
            paused1 = page.get_attribute("[data-pause]", "aria-pressed")
            page.hover("#fin-title")
            page.wait_for_timeout(300)
            page.mouse.move(10, 400)
            page.wait_for_timeout(300)
            paused2 = page.get_attribute("[data-pause]", "aria-pressed")
            check("D3 explicit pause persists after pointer leaves", paused1 == "true" and paused2 == "true", f"{paused1}/{paused2}")
            ctx.close()

            # ---- T7: key internal links return 200 and have content (G) ----
            ctx = browser.new_context(viewport={"width": 1360, "height": 909})
            page = ctx.new_page()
            routes = ["/showcase/", "/portfolio/", "/try/", "/tools/", "/blog/", "/contacts/", "/ai/", "/status/",
                      "/showcase/03-stroyka-ks-panel/", "/demo/ny-record/", "/tools/parser/", "/tools/smeta/", "/tools/ks23/"]
            broken = []
            for r in routes:
                resp = page.goto(BASE + r, wait_until="domcontentloaded")
                if resp.status != 200 or page.locator("h1").count() == 0:
                    broken.append((r, resp.status if resp else None))
            check("G1 all key routes open with H1", not broken, broken)
            ctx.close()

            browser.close()
    finally:
        server.terminate()
        server.wait()
    failed = [r for r in results if not r[1]]
    print(f"\nTOTAL: {len(results) - len(failed)}/{len(results)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(run())
