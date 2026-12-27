"""Второй заход QA 27.12.2026: F2–F8, D-матрица, H-переполнения.
Run: python tests/qa-2026-12-27/test_second_pass.py
Локальный сервер 127.0.0.1:8927, headless Chromium. Прод не затрагивается.
"""
import json
import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PORT = 8927
BASE = f"http://127.0.0.1:{PORT}"
results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(detail)) if detail and not cond else ""))


def start_server():
    p = subprocess.Popen(
        [sys.executable, os.path.join(os.path.dirname(__file__), "serve.py"), str(PORT)],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(1.0)
    return p


def test_home(browser):
    ctx = browser.new_context(viewport={"width": 1360, "height": 909})
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(1500)

    # F2: цена заметнее, основное действие крупное, аудит — отдельной строкой
    price_fs = page.evaluate("parseFloat(getComputedStyle(document.querySelector('.fin-hero-price a')).fontSize)")
    cta_h = page.evaluate("document.querySelector('.fin-hero-cta .fin-contact-btn').getBoundingClientRect().height")
    audit_box = page.evaluate("(()=>{const a=document.querySelector('.fin-hero-audit').getBoundingClientRect(); const d=document.querySelector('.fin-hero-demo').getBoundingClientRect(); return {aTop:a.top,aBottom:a.bottom,dBottom:d.bottom};})()")
    check("F2 hero price font >= 14px", price_fs >= 14, price_fs)
    check("F2 primary CTA >= 52px", cta_h >= 52, cta_h)
    check("F2 audit link on its own line", audit_box["aTop"] >= audit_box["dBottom"] - 2, audit_box)

    # F3: у боковых карточек скрыты пример и действия
    f3 = page.evaluate("""() => [...document.querySelectorAll('.fin-slide')].every(s => {
      if (s.classList.contains('is-active')) return true;
      const ex = s.querySelector('[data-example]'), ac = s.querySelector('.sv-actions');
      return (!ex || getComputedStyle(ex).visibility === 'hidden') && (!ac || getComputedStyle(ac).visibility === 'hidden');
    })""")
    check("F3 side cards hide text/buttons", f3)

    # F4: управление одной группой, активная позиция отличается
    f4 = page.evaluate("""() => {
      const ctrl = document.querySelector('.fin-ctrl');
      const st = getComputedStyle(ctrl);
      const ticks = [...document.querySelectorAll('.fin-tick')];
      const active = document.querySelector('.fin-tick[aria-current="true"]');
      const bw = active ? getComputedStyle(active, '::before').width : '';
      return { display: st.display, dir: st.flexDirection, inside: ticks.every(t => ctrl.contains(t)),
               tickW: ticks[0].getBoundingClientRect().width, activeBeforeW: parseFloat(bw) || 0 };
    }""")
    check("F4 controls in one flex group", f4["display"] == "flex" and f4["inside"])
    check("F4 active tick differs in size", f4["activeBeforeW"] > 12, f4["activeBeforeW"])
    check("F4 tick touch area >= 18px", f4["tickW"] >= 18, f4["tickW"])

    # F5: плашка отдельно, цена крупная, карточки выровнены
    f5 = page.evaluate("""() => {
      const cards = [...document.querySelectorAll('.fin-plan')];
      const priceFs = parseFloat(getComputedStyle(cards[0].querySelector('.fin-plan-price')).fontSize);
      const titles = cards.map(c => c.querySelector('.fin-plan-name > span').getBoundingClientRect().top);
      const prices = cards.map(c => c.querySelector('.fin-plan-price').getBoundingClientRect().top);
      const buttons = cards.map(c => c.querySelector('.fin-plan-btn').getBoundingClientRect().bottom);
      const badge = cards[1].querySelector('.fin-rec');
      const name = cards[1].querySelector('.fin-plan-name');
      const badgeBox = badge.getBoundingClientRect(), nameBox = name.getBoundingClientRect();
      return { priceFs,
        titleSpread: Math.max(...titles) - Math.min(...titles),
        priceSpread: Math.max(...prices) - Math.min(...prices),
        buttonSpread: Math.max(...buttons) - Math.min(...buttons),
        badgeSeparate: badgeBox.bottom <= nameBox.top + 1 };
    }""")
    check("F5 price >= 22px", f5["priceFs"] >= 22, f5["priceFs"])
    check("F5 badge separated from name", f5["badgeSeparate"], f5)
    check("F5 title/price/button rows aligned", f5["titleSpread"] <= 2 and f5["priceSpread"] <= 2 and f5["buttonSpread"] <= 2, f5)

    # F6: компактный рейтинг и фото рядом с автором
    f6 = page.evaluate("""() => {
      const s = document.querySelector('[data-reviews-summary]');
      const avatar = document.querySelector('.fin-review-ident .fin-review-avatar img');
      const card = document.querySelector('.fin-review-card');
      return { sw: s.getBoundingClientRect().width, cw: document.querySelector('.fin-reviews').getBoundingClientRect().width,
               avatar: !!avatar, avatarInTop: !!(avatar && avatar.closest('.fin-review-top')) };
    }""")
    check("F6 rating is compact pill", f6["sw"] < f6["cw"] * 0.75, f6)
    check("F6 photo next to author", f6["avatar"] and f6["avatarInTop"], f6)

    # F7: на прокрутке плашка сворачивается, футер не перекрыт
    page.evaluate("window.scrollTo(0, 1400)")
    page.wait_for_timeout(500)
    f7 = page.evaluate("""() => {
      const root = document.getElementById('agw');
      const l = root && root.querySelector('.agw-launch').getBoundingClientRect();
      const foot = getComputedStyle(document.querySelector('.fin-foot')).paddingBottom;
      return { compact: root && root.classList.contains('is-compact'), w: l ? l.width : 0, footPad: parseFloat(foot) || 0 };
    }""")
    check("F7 chat collapsed on scroll", f7["compact"] and f7["w"] <= 54, f7)
    check("F7 footer reserves space for chat", f7["footPad"] >= 64, f7)

    # F8: аудит — группировка, 3 разные рекомендации, отсутствие возраста домена в топе
    report = {
        "id": "la_qa_second_pass", "url": "https://example.ru/", "format_label": "Сайт / лендинг",
        "checked_at": "2026-12-27T10:00:00", "duration_ms": 2900, "verdict": "Есть кнопка, но форма спрятана.",
        "scores": {"total": 88, "grade": "B"},
        "metrics": [{"label": "HTTPS", "value": "да", "status": "ok"}],
        "findings": [
            {"severity": "medium", "title": "Нет COOP", "what": "COOP не задан", "recommendation": "Добавьте заголовки безопасности"},
            {"severity": "medium", "title": "Нет CORP", "what": "CORP не задан", "recommendation": "Добавьте заголовки безопасности"},
            {"severity": "low", "title": "Возраст домена", "what": "Домен новый", "recommendation": "Подождите"},
            {"severity": "high", "title": "Нет кнопки", "what": "Кнопка не найдена", "recommendation": "Добавьте кнопку заявки"},
            {"severity": "high", "title": "Скорость загрузки", "what": "LCP 4 с", "recommendation": "Сожмите изображения"},
        ],
        "recommendations_top3": ["Добавьте заголовки безопасности", "Добавьте заголовки безопасности"],
        "locked_sections": ["Метрики"], "full": False,
    }
    page.route("**/api/link-audit", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps({
        "ok": True, "audit_id": report["id"], "url": report["url"], "demo": report,
        "quota": {"used": 1, "limit": 1, "reset_at": "2026-12-28T00:00:00"}, "price_rub": 500,
    })))
    page.goto(BASE + "/#quick-audit", wait_until="networkidle")
    page.wait_for_timeout(600)
    page.fill("#audit-url", "example.ru")
    page.click("#quick-audit [type=submit]")
    page.wait_for_timeout(1200)
    f8 = page.evaluate("""() => {
      const findings = [...document.querySelectorAll('.dy-report-finding')];
      const actions = [...document.querySelectorAll('.dy-report-actions li')].map(x => x.textContent);
      const score = document.querySelector('.dy-report-score');
      const note = [...document.querySelectorAll('.dy-report-note')].some(n => /не доказывает/i.test(n.textContent));
      const limit = document.querySelector('#audit-url') ? !document.querySelector('#quick-audit [type=submit]').disabled : null;
      const openLast = document.querySelector('[data-open-last]');
      return { count: findings.length, grouped: findings.some(f => /2 замечания/.test(f.textContent)),
               actions, scoreFs: score ? parseFloat(getComputedStyle(score).fontSize) : 0,
               ageNote: note, startDisabledAtLimit: limit === false, openLastVisible: openLast && !openLast.hidden };
    }""")
    check("F8 findings grouped (COOP+CORP = 1)", f8["grouped"], f8)
    check("F8 three distinct priority actions", len(f8["actions"]) == 3 and len(set(f8["actions"])) == 3, f8["actions"])
    check("F8 domain age not in top actions", all("возраст" not in a.lower() for a in f8["actions"]), f8["actions"])
    check("F8 score heading enlarged", f8["scoreFs"] >= 18, f8)
    check("F8 domain age caveat shown", f8["ageNote"], f8)
    check("E limit state: start disabled and last report available", f8["startDisabledAtLimit"] and f8["openLastVisible"], f8)
    check("E reset timezone labelled", "МСК" in page.inner_text("#audit-hint") or "МСК" in page.inner_text("#audit-error"), page.inner_text("#audit-hint"))
    ctx.close()

    # H: горизонтальное переполнение на 320/390/1360/1440
    for w, h in ((320, 568), (390, 844), (1360, 909), (1440, 900)):
        ctx = browser.new_context(viewport={"width": w, "height": h})
        page = ctx.new_page()
        page.goto(BASE + "/", wait_until="networkidle")
        page.wait_for_timeout(500)
        sw = page.evaluate("document.documentElement.scrollWidth")
        check(f"H home no horizontal overflow at {w}x{h}", sw <= w + 1, sw)
        if w == 390:
            ticks = page.evaluate("(()=>{const t=document.querySelector('.fin-ticks'); return {display:getComputedStyle(t).display, count:t.children.length};})()")
            check("F4 mobile keeps all 8 tick controls", ticks["display"] != "none" and ticks["count"] == 8, ticks)
        ctx.close()


def test_chat(browser):
    ctx = browser.new_context(viewport={"width": 1360, "height": 909})
    page = ctx.new_page()
    page.goto(BASE + "/?agw=simple", wait_until="networkidle")
    page.wait_for_timeout(800)
    page.click(".agw-launch")
    page.wait_for_timeout(300)
    page.fill("#agw-input", "Сколько стоит сверка КС-2 со сметой и где открыть демо?")
    page.press("#agw-input", "Enter")
    page.wait_for_timeout(700)
    log = page.inner_text("[data-agw-log]")
    check("C chat control query: direct catalog answer", "/showcase/03-stroyka-ks-panel/" in log and "от 55 000 ₽" in log and "7–10 дней" in log, log[-300:])
    check("C chat control query: separate check price clarified", "отдельной сверки уточню по объёму документов" in log.lower(), log[-300:])
    ctx.close()


def test_d_matrix(browser):
    ctx = browser.new_context(viewport={"width": 1360, "height": 909})
    page = ctx.new_page()
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(1500)
    sectors = ["general", "services", "retail", "construction", "production", "logistics", "other"]
    services = ["audit", "interfaces", "crm", "automation", "ai", "analytics", "support", "turnkey"]
    expected = page.evaluate("window.DyCatalog.pairs")
    bad = []
    cross = {("retail", "crm"), ("retail", "analytics"), ("construction", "crm"), ("production", "crm"), ("logistics", "crm"), ("other", "crm")}
    for sec in sectors:
        page.select_option("[data-sector]", sec)
        page.wait_for_timeout(150)
        for svc in services:
            key = sec + "|" + svc
            exp = expected[key]
            got = page.evaluate("""(svc) => {
              const s = document.querySelector('.fin-slide[data-service="' + svc + '"]');
              const ex = s.querySelector('[data-example]');
              const secLink = s.querySelector('[data-secondary]');
              const main = s.querySelector('[data-primary]');
              return { text: ex ? ex.textContent.trim() : '', label: secLink ? secLink.textContent.trim() : '',
                       href: secLink ? secLink.getAttribute('href') : '', hidden: secLink ? secLink.hidden : true,
                       main: main ? main.getAttribute('href') : '' };
            }""", svc)
            if got["text"] != exp["card"]:
                bad.append((key, "text", got["text"], exp["card"]))
            if got["main"] != exp["discuss"]:
                bad.append((key, "primary", got["main"], exp["discuss"]))
            if exp["duplicate"]:
                if not got["hidden"]:
                    bad.append((key, "duplicate visible"))
            else:
                if got["hidden"]:
                    bad.append((key, "secondary hidden", exp["action2"]))
                elif got["label"] != exp["action2"]:
                    bad.append((key, "label", got["label"], exp["action2"]))
                elif (sec, svc) in cross and got["label"] != "Похожий пример":
                    bad.append((key, "cross label", got["label"]))
    check("D: 56 комбинаций карусели совпадают с каталогом, смежные подписаны «Похожий пример»", not bad, bad[:5])

    # niche: Другое → Ветеринарная клиника → Применить
    page.select_option("[data-sector]", "other")
    page.wait_for_timeout(150)
    page.fill("[data-niche-input]", "Ветеринарная клиника")
    page.click("[data-niche-apply]")
    page.wait_for_timeout(400)
    niche = page.evaluate("""() => {
      const s = document.querySelector('.fin-slide[data-service="interfaces"]');
      const link = s.querySelector('[data-secondary]');
      return { text: s.querySelector('[data-example]').textContent,
               label: link.textContent.trim(), href: link.getAttribute('href') };
    }""")
    check("D niche clinic: запись на приём, напоминания, повторные визиты",
          all(w in niche["text"].lower() for w in ("запись на приём", "напоминания", "повторные визиты")), niche)
    check("D niche clinic: подпись «Похожий пример» и демо записи",
          niche["label"] == "Похожий пример" and niche["href"].startswith("/demo/ny-record"), niche)
    page.fill("[data-niche-input]", "Ремонт подводных лодок")
    page.click("[data-niche-apply]")
    page.wait_for_timeout(300)
    other = page.inner_text("[data-niche-note]")
    check("D unknown niche: asked to describe process, no fake case", "уточним процесс" in other, other)

    # keyboard 1→8, 8→1, Home/End and rapid edge clicks
    page.select_option("[data-sector]", "general")
    page.wait_for_timeout(200)
    page.locator(".fin-viewport").focus()
    page.keyboard.press("Home")
    page.wait_for_timeout(700)
    first = page.evaluate("document.querySelector('.fin-slide.is-active')?.dataset.service")
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(700)
    last = page.evaluate("document.querySelector('.fin-slide.is-active')?.dataset.service")
    page.keyboard.press("End")
    page.wait_for_timeout(700)
    last2 = page.evaluate("document.querySelector('.fin-slide.is-active')?.dataset.service")
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(700)
    first2 = page.evaluate("document.querySelector('.fin-slide.is-active')?.dataset.service")
    check("D keyboard 1->8 and 8->1", first == "audit" and last == "turnkey" and last2 == "turnkey" and first2 == "audit", (first, last, last2, first2))
    for _ in range(20):
        page.click("[data-next]")
        page.wait_for_timeout(30)
    page.wait_for_timeout(900)
    after20 = page.evaluate("document.querySelectorAll('.fin-slide.is-active').length")
    check("D 20 rapid clicks on edge keep one active slide", after20 == 1, after20)

    # form: отрасль и услуга в заявке для всех 56 сочетаний
    page2 = ctx.new_page()
    form_bad = []
    for sec in sectors:
        for svc in services:
            page2.goto(BASE + f"/contacts/?service={svc}&sector={sec}#lead", wait_until="domcontentloaded")
            page2.wait_for_timeout(80)
            txt = page2.inner_text("[data-lead-summary]") if page2.locator("[data-lead-summary]").count() else ""
            if expected[sec + "|" + svc]["sectorTitle"] not in txt or expected[sec + "|" + svc]["serviceTitle"] not in txt:
                form_bad.append((sec, svc))
    check("D: форма получает отрасль и услугу во всех 56 сочетаниях", not form_bad, form_bad[:5])

    # 21 сочетание отрасль × тариф
    pkg_bad = []
    for sec in sectors:
        for pkg in ("start", "business", "turnkey"):
            page2.goto(BASE + f"/contacts/?package={pkg}&sector={sec}&service=interfaces#lead", wait_until="domcontentloaded")
            page2.wait_for_timeout(80)
            txt = page2.inner_text("[data-lead-summary]")
            desc = page2.evaluate("(a)=>window.DySectorPlans.description(a[0], a[1])", [sec, pkg])
            sector_title = page2.evaluate("(s)=>window.DyCatalog.sectors[s]", sec)
            if sector_title not in txt or (desc and desc not in txt):
                pkg_bad.append((sec, pkg, txt[:100]))
    check("D: 21 сочетание отрасль × тариф — описание и сфера в заявке", not pkg_bad, pkg_bad[:5])
    ctx.close()

    # mobile overflow after F changes (carousel controls etc.)
    for w, h in ((320, 568), (390, 844), (1360, 909), (1440, 900)):
        ctx = browser.new_context(viewport={"width": w, "height": h})
        p = ctx.new_page()
        for path in ("/contacts/", "/showcase/", "/try/", "/tools/", "/blog/"):
            p.goto(BASE + path, wait_until="domcontentloaded")
            p.wait_for_timeout(150)
            sw = p.evaluate("document.documentElement.scrollWidth")
            if sw > w + 1:
                check(f"H {path} overflow at {w}", False, sw)
        ctx.close()
    check("H internal pages no horizontal overflow at 320/390/1360/1440", True)


def run():
    server = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            test_home(browser)
            test_chat(browser)
            test_d_matrix(browser)
            browser.close()
    finally:
        server.terminate()
        server.wait()
    failed = [r for r in results if not r[1]]
    print(f"\nTOTAL: {len(results) - len(failed)}/{len(results)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(run())
