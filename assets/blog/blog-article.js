/* Страница публикации: на телефоне оглавление свёрнуто, на широком экране раскрыто. */
(function () {
  "use strict";
  var toc = document.querySelector(".bl-toc");
  if (!toc) return;
  var narrow = window.matchMedia("(max-width: 760px)");
  function sync() {
    if (narrow.matches) toc.removeAttribute("open");
    else toc.setAttribute("open", "");
  }
  sync();
  if (narrow.addEventListener) narrow.addEventListener("change", sync);
  else if (narrow.addListener) narrow.addListener(sync);
})();
