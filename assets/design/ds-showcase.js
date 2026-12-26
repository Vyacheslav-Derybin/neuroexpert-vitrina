/* Дерябин · общие действия оболочки витрины. */
(function () {
  'use strict';

  const sector = new URLSearchParams(location.search).get('sector');
  if (['general','services','retail','construction','production','logistics','other'].includes(sector)) {
    document.querySelectorAll('a[href^="/contacts/?task="]').forEach(a => {
      const u = new URL(a.href); u.searchParams.set('sector', sector); a.href = u.pathname + u.search + u.hash;
    });
  }
  function resetDemo() {
    var command = document.querySelector('[data-cmd="reset-demo"]');
    if (command) {
      command.click();
      return;
    }
    var explicit = document.getElementById('btn-reset');
    if (explicit) {
      explicit.click();
      return;
    }
    window.location.reload();
  }

  document.querySelectorAll('[data-sc-reset]').forEach(function (button) {
    button.addEventListener('click', resetDemo);
  });
})();
