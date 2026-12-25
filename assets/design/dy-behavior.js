/* Дерябин · поведение компонентов дизайн-системы.
   Диалог (Escape, возврат фокуса), меню, аккордеон, фильтр, асинхронные состояния, форма. */
(function () {
  'use strict';

  /* ---------- Диалог: открытие, закрытие, возврат фокуса к источнику ---------- */
  document.querySelectorAll('[data-dy-dialog-open]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var dialog = document.getElementById(trigger.getAttribute('data-dy-dialog-open'));
      if (!dialog) return;
      dialog._dyReturn = trigger;
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      var target = dialog.querySelector('[data-dy-autofocus]') || dialog.querySelector('button, [href], input, select, textarea');
      if (target) target.focus();
    });
  });

  document.querySelectorAll('dialog.dy-dialog').forEach(function (dialog) {
    dialog.querySelectorAll('[data-dy-dialog-close]').forEach(function (button) {
      button.addEventListener('click', function () { dialog.close(); });
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (dialog._dyReturn && document.contains(dialog._dyReturn)) dialog._dyReturn.focus();
    });
  });

  /* ---------- Меню на узком экране ---------- */
  document.querySelectorAll('[data-dy-nav-toggle]').forEach(function (toggle) {
    var nav = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!nav) return;
    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  });

  /* ---------- Аккордеон: необязательное правило «один открыт» ---------- */
  document.querySelectorAll('[data-dy-accordion-exclusive]').forEach(function (group) {
    var items = Array.prototype.slice.call(group.querySelectorAll('details'));
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) {
          if (other !== item && other.open) other.open = false;
        });
      });
    });
  });

  /* ---------- Фильтр ---------- */
  document.querySelectorAll('[data-dy-filter]').forEach(function (group) {
    var target = document.querySelector(group.getAttribute('data-dy-filter-target') || '');
    var chips = Array.prototype.slice.call(group.querySelectorAll('[data-dy-filter-chip]'));
    var items = target ? Array.prototype.slice.call(target.querySelectorAll('[data-dy-filter-item]')) : [];
    var empty = target
      ? (target.querySelector('[data-dy-filter-empty]') || (target.parentElement && target.parentElement.querySelector('[data-dy-filter-empty]')))
      : null;
    var status = document.querySelector(group.getAttribute('data-dy-filter-status') || '');

    function apply(value) {
      chips.forEach(function (chip) {
        chip.setAttribute('aria-pressed', String(chip.getAttribute('data-dy-filter-chip') === value));
      });
      var shown = 0;
      items.forEach(function (item) {
        var matches = value === 'all' || item.getAttribute('data-dy-filter-item') === value;
        item.hidden = !matches;
        if (matches) shown += 1;
      });
      if (empty) empty.hidden = !(shown === 0 && items.length > 0);
      if (status) status.textContent = 'Показано ' + shown + ' из ' + items.length;
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        apply(chip.getAttribute('data-dy-filter-chip'));
      });
    });
    if (group.id) {
      document.querySelectorAll('[data-dy-filter-reset="' + group.id + '"]').forEach(function (button) {
        button.addEventListener('click', function () {
          var all = chips.filter(function (chip) { return chip.getAttribute('data-dy-filter-chip') === 'all'; })[0] || chips[0];
          if (all) {
            apply(all.getAttribute('data-dy-filter-chip'));
            all.focus();
          }
        });
      });
    }
  });

  /* ---------- Асинхронные состояния: загрузка, контент, пусто, ошибка, повтор, успех ---------- */
  document.querySelectorAll('[data-dy-async]').forEach(function (root) {
    var slot = root.querySelector('.dy-async-slot');
    var states = Array.prototype.slice.call(root.querySelectorAll('[data-dy-async-state]'));
    var delay = Number(root.getAttribute('data-dy-async-delay') || 1100);
    var timer = null;

    function show(name) {
      states.forEach(function (state) {
        state.hidden = state.getAttribute('data-dy-async-state') !== name;
      });
      if (slot) slot.setAttribute('aria-busy', String(name === 'loading'));
    }

    function later(name, wait) {
      window.clearTimeout(timer);
      show('loading');
      timer = window.setTimeout(function () { show(name); }, wait || delay);
    }

    root.addEventListener('click', function (event) {
      var button = event.target.closest('[data-dy-async-action]');
      if (!button) return;
      var action = button.getAttribute('data-dy-async-action');
      if (action === 'load' || action === 'retry') later('success');
      else if (action === 'error') later('error', Math.min(delay, 600));
      else if (action === 'empty') later('empty');
      else if (action === 'content' || action === 'reset') {
        window.clearTimeout(timer);
        show('content');
      }
    });
  });

  /* ---------- Форма: подсказки и ошибки связаны с полями, успех подтверждается ---------- */
  document.querySelectorAll('[data-dy-form-demo]').forEach(function (form) {
    var email = form.querySelector('[data-dy-form-email]');
    var emailError = form.querySelector('[data-dy-form-email-error]');
    var consent = form.querySelector('[data-dy-form-consent]');
    var consentError = form.querySelector('[data-dy-form-consent-error]');
    var result = form.querySelector('[data-dy-form-result]');
    var submit = form.querySelector('[type="submit"]');
    var timer = null;

    function setError(field, error, message) {
      if (!field || !error) return false;
      field.setAttribute('aria-invalid', String(Boolean(message)));
      error.hidden = !message;
      if (message) error.querySelector('[data-dy-error-text]').textContent = message;
      return !message;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (result) result.hidden = true;
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((email && email.value || '').trim());
      var okEmail = setError(email, emailError, emailOk ? '' : 'Укажите email в формате name@example.ru');
      var okConsent = setError(consent, consentError, consent && consent.checked ? '' : 'Подтвердите согласие на обработку заявки');
      if (!okEmail) { if (email) email.focus(); return; }
      if (!okConsent) { if (consent) consent.focus(); return; }
      if (submit) {
        submit.disabled = true;
        submit.textContent = 'Отправляем…';
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        if (submit) {
          submit.disabled = false;
          submit.textContent = 'Отправить заявку';
        }
        if (result) result.hidden = false;
      }, 700);
    });
  });
})();
