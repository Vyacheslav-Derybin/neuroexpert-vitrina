document.documentElement.classList.add("js");
(function () {
  "use strict";
  var KEY = "site-theme";
  var map = { drawing: "glass", glass: "drawing" };
  function current() {
    var t = document.documentElement.getAttribute("data-theme");
    return t === "glass" ? "glass" : "drawing";
  }
  function apply(t) {
    document.documentElement.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "glass" ? "#0e0f13" : "#f7f3ec");
  }
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === "glass" || saved === "drawing") apply(saved);
    else apply("drawing");
  } catch (e) {
    apply("drawing");
  }
  document.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest(".theme-btn") : null;
    if (!btn) return;
    var next = map[current()];
    apply(next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
    var label = btn.getAttribute("aria-label");
    if (label === "Переключить тему") {
      btn.setAttribute("aria-label", "Тема: " + (next === "glass" ? "Стекло" : "Чертёж"));
    }
  });
})();
