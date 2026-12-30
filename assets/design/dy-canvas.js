/* Deryabin Studio / Monolith. One background, no canvas repaint loop. */
(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  if (!body || root.classList.contains('ml-root')) return;
  const embedded = window.parent !== window && new URLSearchParams(location.search).get('preview') === 'studio';
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('monolith.css?v=20261230', document.currentScript.src).href;
  css.addEventListener('load', () => {
    // Let the server-rendered application claim its nodes before adding controls.
    if (location.pathname.startsWith('/demo/ks/') && document.readyState !== 'complete') {
      window.addEventListener('load', () => requestAnimationFrame(mount), { once:true });
    } else mount();
  }, { once: true });
  document.head.append(css);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const key = 'dy-monolith-still';
  let paused = false;
  try { paused = localStorage.getItem(key) === '1'; } catch { /* private browsing */ }

  function button(className, text) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = text;
    return el;
  }

  function mount() {
    root.classList.add('ml-root');
    body.classList.add('ml-page');
    if (embedded) root.classList.add('ml-frame');
    const field = document.createElement('div');
    field.className = 'dy-live-layer ml-field';
    field.setAttribute('aria-hidden', 'true');
    body.append(field);
    const toggle = button('ml-toggle', '');
    function syncMotion() {
      body.classList.toggle('ml-still', paused || document.hidden || reduced.matches);
      toggle.textContent = paused ? 'Включить движение фона' : 'Остановить движение фона';
    }
    toggle.addEventListener('click', () => {
      paused = !paused;
      try { localStorage.setItem(key, paused ? '1' : '0'); } catch { /* session only */ }
      syncMotion();
    });
    syncMotion();
    if (!embedded) (body.querySelector(':scope > footer') || body).append(toggle);
    document.addEventListener('visibilitychange', syncMotion);
    reduced.addEventListener('change', syncMotion);
    window.addEventListener('storage', e => {
      if (e.key === key) { paused = e.newValue === '1'; syncMotion(); }
    });
    let last = -Infinity;
    window.addEventListener('pointermove', e => {
      if (paused || reduced.matches || !pointer.matches || e.timeStamp - last < 80) return;
      last = e.timeStamp;
      field.style.setProperty('--ml-x', (e.clientX / innerWidth - .5) * 2.4 + 'vw');
      field.style.setProperty('--ml-y', (e.clientY / innerHeight - .5) * 2 + 'vh');
    }, { passive: true });
    if (!embedded && typeof HTMLDialogElement !== 'undefined') enablePreviews();
    showChanges();
  }

  function enablePreviews() {
    const routes = /^\/(?:showcase\/0[1-6]-[\w-]+|tools\/(?:smeta|ks23|parser)|demo\/(?:ks|ny-record))\/$/;
    for (const card of document.querySelectorAll('article:is(.sc-card,.try-card,.fin-svc,.pf-case)')) {
      const shot = card.querySelector('.fin-shot,.try-card__media,.in-thumb,.pf-shot');
      if (!shot || shot.closest('a,button') || shot.querySelector('button,a')) continue;
      const link = Array.from(card.querySelectorAll('a[href]')).find(a =>
        a.origin === location.origin && routes.test(a.pathname));
      if (!link) continue;
      const label = card.querySelector('h3,h2')?.textContent.trim() || 'Демо';
      const open = button('ml-start', 'Попробовать');
      open.setAttribute('aria-label', 'Попробовать — ' + label);
      open.setAttribute('aria-haspopup', 'dialog');
      open.addEventListener('click', () => preview(link, label));
      shot.classList.add('ml-shot');
      shot.append(open);
    }
  }

  function preview(link, label) {
    const dialog = document.createElement('dialog');
    dialog.className = 'ml-view';
    dialog.setAttribute('aria-label', label);
    const bar = document.createElement('div');
    bar.className = 'ml-bar';
    const title = document.createElement('strong');
    title.textContent = label;
    const full = document.createElement('a');
    full.className = 'ml-full';
    full.href = link.href;
    full.textContent = 'На всю страницу';
    const close = button('ml-close', '×');
    close.setAttribute('aria-label', 'Закрыть демо');
    close.autofocus = true;
    close.onclick = () => dialog.close();
    bar.append(title, full, close);
    const frame = document.createElement('iframe');
    const url = new URL(link.href);
    url.searchParams.set('preview', 'studio');
    frame.title = label;
    frame.src = url.href;
    dialog.append(bar, frame);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    body.append(dialog);
    dialog.showModal();
  }

  // Flash only actual changed totals, including recalculation after an edit.
  function showChanges() {
    const stats = document.querySelectorAll('#metrics,#kpi-grid,.sums,#dsum,#dcnt,#cfg-price,#cfg-days,#rec-sum-label');
    if (!stats.length || !Element.prototype.animate) return;
    const observer = new MutationObserver(records => {
      if (paused || reduced.matches || document.hidden) return;
      const changed = new Set();
      for (const {target} of records) {
        const node = target.nodeType === 1 ? target : target.parentElement;
        const value = node?.closest('.panel-clean__metric,.kpi,.num,#cfg-price,#cfg-days,#dsum,#dcnt,#rec-sum-label');
        if (value) changed.add(value);
      }
      for (const value of changed) {
        value.animate([{backgroundColor:'var(--ml-selection)'},{}], {duration:620,easing:'ease-out'});
      }
    });
    for (const stat of stats) observer.observe(stat, {childList:true, characterData:true, subtree:true});
  }
})();
