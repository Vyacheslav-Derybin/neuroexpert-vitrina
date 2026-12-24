/* Дерябин · внешняя оболочка для страниц приложения КС-2 / КС-3.
   Приложение собирается Next.js и гидратирует <body>, поэтому шапка, крошки и подвал
   добавляются после загрузки, чтобы не конфликтовать с React. */
(function () {
  "use strict";

  var SPRITE = '<svg class="dy-sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    '<symbol id="dy-i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>' +
    '<symbol id="dy-i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></symbol>' +
    '<symbol id="dy-i-check" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></symbol>' +
    '<symbol id="dy-i-alert" viewBox="0 0 24 24"><path d="M12 3l9.5 17h-19L12 3z"/><path d="M12 9v5M12 17h.01"/></symbol>' +
    '<symbol id="dy-i-chevron-down" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></symbol>' +
    "</svg>";

  var NAV = [
    ["/showcase/", "Решения"],
    ["/try/", "Демо"],
    ["/portfolio/", "Кейсы"],
    ["/tools/", "Инструменты"],
    ["/blog/", "Блог"],
    ["/contacts/", "Контакты"]
  ];

  function currentPage() {
    var p = location.pathname.replace(/\/+$/, "/");
    if (p.indexOf("/demo/ks/demo") === 0) return { label: "Онлайн-демо", href: "/demo/ks/demo/" };
    if (p.indexOf("/demo/ks/cabinet/new") === 0) return { label: "Новый объект", href: "/demo/ks/cabinet/new/" };
    if (p.indexOf("/demo/ks/cabinet/object") === 0) return { label: "Объект", href: "/demo/ks/cabinet/object/" };
    if (p.indexOf("/demo/ks/cabinet") === 0) return { label: "Личный кабинет", href: "/demo/ks/cabinet/" };
    if (p.indexOf("/demo/ks/login") === 0) return { label: "Вход", href: "/demo/ks/login/" };
    return { label: "Приложение", href: "/demo/ks/" };
  }

  function build() {
    if (document.querySelector(".ds-shell-top")) return;
    var main = document.querySelector("main");
    if (main && !main.id) main.id = "main";

    var page = currentPage();
    var nav = NAV.map(function (item) {
      var cur = item[0] === "/tools/" ? ' aria-current="page"' : "";
      return '<a class="dy-nav__link" href="' + item[0] + '"' + cur + ">" + item[1] + "</a>";
    }).join("");
    nav += '<a class="dy-btn dy-nav__action" href="/contacts/?task=ks23#lead">Хочу такой же пилот</a>';

    var top = document.createElement("div");
    top.className = "ds-shell ds-shell-top";
    top.innerHTML =
      '<a class="dy-skip" href="#main">К содержанию</a>' + SPRITE +
      '<header class="dy-header ds-header"><div class="dy-container dy-header__inner">' +
      '<a class="dy-brand" href="/" aria-label="Дерябин, на главную"><span class="dy-brand__mark" aria-hidden="true"></span>Дерябин</a>' +
      '<button class="dy-icon-btn dy-nav-toggle" type="button" aria-controls="ds-main-nav" aria-expanded="false" aria-label="Открыть меню" data-ks-nav-toggle>' +
      '<svg class="dy-icon" aria-hidden="true"><use href="#dy-i-menu"></use></svg></button>' +
      '<nav class="dy-nav" id="ds-main-nav" aria-label="Разделы сайта">' + nav + "</nav>" +
      "</div></header>" +
      '<nav class="dy-container dy-breadcrumbs ds-crumbs" aria-label="Хлебные крошки"><ol>' +
      '<li><a href="/">Главная</a></li>' +
      '<li><a href="/tools/">Инструменты</a></li>' +
      '<li><a href="/tools/ks23/">КС-2 / КС-3</a></li>' +
      '<li aria-current="page"><span>' + page.label + "</span></li>" +
      "</ol></nav>" +
      '<div class="dy-container ds-back" aria-label="Навигация назад">' +
      '<a class="dy-link" href="/tools/">← Все инструменты</a>' +
      '<a class="dy-link" href="/try/">Демо и прототипы</a>' +
      '<a class="dy-link" href="/">На главную</a>' +
      "</div>";

    var footerWrap = document.createElement("div");
    footerWrap.className = "ds-shell ds-shell-footer";
    footerWrap.innerHTML =
      '<footer class="dy-footer ds-footer"><div class="dy-container">' +
      '<div class="dy-footer__grid">' +
      '<div><p class="dy-footer__title">Разделы</p><ul class="dy-footer__list">' +
      '<li><a class="dy-footer__link" href="/">Главная</a></li>' +
      '<li><a class="dy-footer__link" href="/showcase/">Решения</a></li>' +
      '<li><a class="dy-footer__link" href="/try/">Демо и прототипы</a></li>' +
      '<li><a class="dy-footer__link" href="/tools/">Инструменты</a></li>' +
      '<li><a class="dy-footer__link" href="/blog/">Блог</a></li>' +
      '<li><a class="dy-footer__link" href="/contacts/">Контакты</a></li>' +
      "</ul></div>" +
      '<div><p class="dy-footer__title">Инструменты</p><ul class="dy-footer__list">' +
      '<li><a class="dy-footer__link" href="/tools/parser/">Парсеры данных</a></li>' +
      '<li><a class="dy-footer__link" href="/tools/ks23/">КС-2 / КС-3</a></li>' +
      '<li><a class="dy-footer__link" href="/tools/smeta/">Смета в Excel</a></li>' +
      '<li><a class="dy-footer__link" href="/demo/ny-record/">Онлайн-запись</a></li>' +
      "</ul></div>" +
      '<div><p class="dy-footer__title">Документы</p><ul class="dy-footer__list">' +
      '<li><a class="dy-footer__link" href="/privacy.html">Политика обработки данных</a></li>' +
      '<li><a class="dy-footer__link" href="/terms.html">Условия</a></li>' +
      "</ul></div></div>" +
      '<div class="dy-footer__bottom"><span>Вячеслав Дерябин · Нижний Новгород · 2026</span>' +
      "<span>Демо на тестовых данных · файлы обрабатываются в браузере</span></div>" +
      "</div></footer>";

    if (main && main.parentNode) {
      main.parentNode.insertBefore(top, main);
      main.parentNode.insertBefore(footerWrap, main.nextSibling);
    } else {
      document.body.insertBefore(top, document.body.firstChild);
      document.body.appendChild(footerWrap);
    }

    var toggle = top.querySelector("[data-ks-nav-toggle]");
    var menu = top.querySelector("#ds-main-nav");
    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        var open = !menu.classList.contains("is-open");
        menu.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && menu.classList.contains("is-open")) {
          menu.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.focus();
        }
      });
    }
  }

  if (document.readyState === "complete") window.setTimeout(build, 0);
  else window.addEventListener("load", function () { window.setTimeout(build, 0); });
})();
