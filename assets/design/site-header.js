(() => {
  'use strict';
  const header = document.querySelector('.site-head');
  if (!header) return;
  const button = header.querySelector('.site-toggle');
  const nav = header.querySelector('nav');
  const compact = matchMedia('(max-width: 68rem)');
  const expanded = () => button.getAttribute('aria-expanded') === 'true';

  function toggle(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.hidden = compact.matches && !open;
    if (open) nav.querySelector('a').focus();
  }
  function resize() {
    const active = document.activeElement;
    button.hidden = !compact.matches;
    toggle(false);
    if (compact.matches && nav.contains(active)) button.focus();
    if (!compact.matches && active === button) nav.querySelector('a').focus();
  }
  resize();
  compact.addEventListener('change', resize);
  button.addEventListener('click', () => toggle(!expanded()));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded()) {
      event.preventDefault();
      toggle(false);
      button.focus();
    }
  });
  // Не зацикливаем Tab: переход к CTA или в содержимое закрывает список.
  document.addEventListener('focusin', event => {
    if (expanded() && !nav.contains(event.target) && event.target !== button) toggle(false);
  });
  document.addEventListener('click', event => {
    if (expanded() && !button.contains(event.target)) toggle(false);
  });

  const prices = document.getElementById('prices');
  const logo = header.querySelector('.site-logo[aria-current]');
  if (prices && logo) {
    const link = nav.querySelector('[href="/#prices"]');
    const mark = () => {
      const rect = prices.getBoundingClientRect();
      const line = header.offsetHeight + innerHeight * 0.2;
      const visible = rect.top <= line && rect.bottom > line;
      if (visible === link.hasAttribute('aria-current')) return;
      (visible ? logo : link).removeAttribute('aria-current');
      (visible ? link : logo).setAttribute('aria-current', visible ? 'location' : 'page');
    };
    addEventListener('scroll', mark, { passive: true });
    addEventListener('resize', mark);
    mark();
  }
})();
