/* Общее поведение: меню, тень шапки, появление блоков. */
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var button = header && header.querySelector(".menu-btn");
  var nav = header && header.querySelector(".site-nav");

  function setMenu(open) {
    if (!header || !button) return;
    header.classList.toggle("open", open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (button) {
    button.addEventListener("click", function () {
      setMenu(!header.classList.contains("open"));
    });
    if (nav) {
      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () { setMenu(false); });
      });
    }
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMenu(false);
    });
    document.addEventListener("click", function (event) {
      if (!header.contains(event.target)) setMenu(false);
    });
  }

  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var items = document.querySelectorAll(".reveal,.rv");
  if (items.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    items.forEach(function (item) { io.observe(item); });
  } else {
    items.forEach(function (item) { item.classList.add("is-in"); });
  }

  var pageLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));
  if (pageLinks.length && "IntersectionObserver" in window) {
    var sections = pageLinks.map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    }).filter(Boolean);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        pageLinks.forEach(function (link) { link.removeAttribute("aria-current"); });
        var active = pageLinks.find(function (link) {
          return link.getAttribute("href") === "#" + entry.target.id;
        });
        if (active) active.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (section) { spy.observe(section); });
  }
})();
