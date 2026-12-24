/* Дерябин · общие действия оболочки витрины. */
(function () {
  'use strict';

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
