/* Attribution is shared by the storefront and the Mini App at /app/. */
(() => {
  "use strict";
  if (window.DyAttribution) return;
  const counter = 115762309;
  const consentKey = "dy-metrika-consent-v1";
  const campaignKey = "dy-campaign-v1";
  function read(area, key) {
    try { return JSON.parse(window[area].getItem(key)); } catch { return null; }
  }
  function write(area, key, value) {
    try { window[area].setItem(key, JSON.stringify(value)); } catch { /* private browsing */ }
  }
  function tags(entries) {
    const result = {};
    for (const [key, value] of entries) {
      if (/^utm_[a-z0-9_]{1,48}$/i.test(key) && typeof value === "string" && value && Object.keys(result).length < 18) {
        result[key.toLowerCase()] = value.slice(0, 250);
      }
    }
    return result;
  }
  const incoming = tags(new URLSearchParams(location.search));
  const campaign = Object.keys(incoming).length ? incoming : tags(Object.entries(read("sessionStorage", campaignKey) || {}));
  if (Object.keys(incoming).length) write("sessionStorage", campaignKey, incoming);
  window.DyAttribution = { campaign };
  if (location.hostname !== "ai-deryabin.ru" || location.protocol !== "https:") return;

  let active = false;
  const previous = read("sessionStorage", "dy-counted-leads");
  const counted = new Set(Array.isArray(previous) ? previous : []);
  function enable() {
    if (active) return;
    // The local Telegram SDK has already captured its launch parameters at DOMContentLoaded.
    // Remove authentication fields from the address before loading third-party code.
    if (location.pathname.startsWith("/app/")) {
      const clean = new URL(location.href);
      if (/tgWebApp/i.test(clean.hash)) {
        if (!window.Telegram?.WebApp) return;
        clean.hash = "";
      }
      for (const key of Array.from(clean.searchParams.keys())) {
        if (/^tgWebApp/i.test(key)) clean.searchParams.delete(key);
      }
      if (clean.href !== location.href) history.replaceState(history.state, "", clean.href);
    }
    const page = new URL(location.pathname, location.origin);
    for (const [key, value] of Object.entries(campaign)) page.searchParams.set(key, value);
    const clickId = new URLSearchParams(location.search).get("yclid");
    if (clickId && /^\d{1,32}$/.test(clickId)) page.searchParams.set("yclid", clickId);
    let referrer = "";
    try { referrer = new URL(document.referrer).origin; } catch { /* direct visit */ }
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = window.ym.l || Date.now();
    window.ym(counter, "init", { defer: true, url: page.href, referrer, clickmap: false,
      trackLinks: false, webvisor: false, accurateTrackBounce: false, sendTitle: false });
    window.ym(counter, "hit", page.href, { referer: referrer });
    const tag = document.createElement("script");
    tag.async = true;
    tag.referrerPolicy = "no-referrer";
    tag.src = "https://mc.yandex.ru/metrika/tag.js?id=" + counter;
    document.head.append(tag);
    active = true;
  }
  document.addEventListener("dy:lead-sent", event => {
    const id = event.detail?.id;
    if (!active || !id || counted.has(String(id))) return;
    counted.add(String(id));
    write("sessionStorage", "dy-counted-leads", Array.from(counted).slice(-200));
    window.ym(counter, "reachGoal", "lead_confirmed");
  });
  function choose(trigger) {
    if (document.getElementById("dy-metrika-choice")) return;
    const opener = trigger?.currentTarget;
    const box = document.createElement("aside");
    box.id = "dy-metrika-choice";
    box.setAttribute("aria-label", "Настройки аналитики");
    box.innerHTML = '<p>Разрешить Яндекс Метрике учитывать визиты и подтверждённые заявки? <a href="/privacy.html">Об аналитике</a></p><button type="button" value="allow">Разрешить</button> <button type="button" value="deny">Отказаться</button>';
    box.addEventListener("click", event => {
      if (!(event.target instanceof HTMLButtonElement)) return;
      const answer = event.target.value;
      write("localStorage", consentKey, answer);
      box.remove();
      opener?.focus();
      if (answer === "allow") enable();
      else if (active) { active = false; window.ym(counter, "destruct"); }
    });
    document.body.append(box);
    if (trigger) box.querySelector("button").focus();
  }
  function init() {
    const settings = document.querySelector("[data-metrika-settings]");
    if (settings) settings.addEventListener("click", choose);
    const saved = read("localStorage", consentKey);
    if (saved === "allow") enable();
    else if (saved !== "deny") choose();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
