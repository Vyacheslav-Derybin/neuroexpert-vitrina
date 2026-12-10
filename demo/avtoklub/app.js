/* Автоклуб8: демо онлайн-записи. Данные только в localStorage браузера. */
(function () {
  "use strict";

  var SERVICES = [
    { id: "oil", name: "Замена масла и фильтров", price: "3 900 ₽", mins: 45 },
    { id: "tires", name: "Шиномонтаж сезонный", price: "от 2 800 ₽", mins: 60 },
    { id: "diag", name: "Диагностика подвески", price: "2 400 ₽", mins: 40 },
    { id: "brakes", name: "Замена тормозных колодок", price: "3 200 ₽", mins: 50 }
  ];
  var SLOTS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
  var KEY = "avtoklub8.bookings.v1";
  var STATUSES = ["Новая", "В работе", "Готово"];

  var form = document.getElementById("bookForm");
  var select = document.getElementById("serviceSelect");
  var dateInput = document.getElementById("dateInput");
  var slotsBox = document.getElementById("slots");
  var slotHint = document.getElementById("slotHint");
  var errorBox = document.getElementById("formError");
  var successBox = document.getElementById("bookSuccess");
  var mineList = document.getElementById("mineList");
  var mineEmpty = document.getElementById("mineEmpty");
  var mineCnt = document.getElementById("mineCnt");
  var adminList = document.getElementById("adminList");
  var shopList = document.getElementById("shopList");
  var tabAdmin = document.getElementById("tabAdmin");
  var tabShop = document.getElementById("tabShop");

  var selectedSlot = null;
  var bookings = [];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayStr(offset) {
    var d = new Date();
    d.setDate(d.getDate() + offset);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function prettyDate(str) {
    var parts = str.split("-");
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", weekday: "short" });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function serviceById(id) {
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].id === id) return SERVICES[i];
    return SERVICES[0];
  }
  function seed() {
    return [
      { id: "seed1", code: "АК8-DEMO1", serviceId: "oil", date: dayStr(0), time: "11:00", name: "Дмитрий К.", phone: "+7 900 111-22-33", car: "Hyundai Solaris", status: "В работе", mine: false },
      { id: "seed2", code: "АК8-DEMO2", serviceId: "tires", date: dayStr(0), time: "15:00", name: "Ольга В.", phone: "+7 900 222-33-44", car: "Kia Rio", status: "Новая", mine: false },
      { id: "seed3", code: "АК8-DEMO3", serviceId: "diag", date: dayStr(1), time: "10:00", name: "Сергей П.", phone: "+7 900 333-44-55", car: "Volkswagen Polo", status: "Готово", mine: false }
    ];
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) {
        bookings = seed();
        save();
        return;
      }
      var parsed = JSON.parse(raw);
      bookings = Array.isArray(parsed) ? parsed : seed();
    } catch (e) {
      bookings = seed();
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(bookings)); } catch (e) { /* демо: переполнено или недоступно */ }
  }
  function isBusy(date, time) {
    var hash = 0;
    var key = date + time;
    for (var i = 0; i < key.length; i++) hash += key.charCodeAt(i);
    if (hash % 5 === 0) return true;
    return bookings.some(function (b) { return b.date === date && b.time === time; });
  }
  function sorted(list) {
    return list.slice().sort(function (a, b) {
      return (a.date + a.time).localeCompare(b.date + b.time);
    });
  }
  function statusClass(status) {
    if (status === "Новая") return "status status-new";
    if (status === "В работе") return "status status-work";
    return "status status-done";
  }

  function renderSlots() {
    var date = dateInput.value || dayStr(1);
    slotsBox.innerHTML = "";
    SLOTS.forEach(function (time) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot";
      btn.textContent = time;
      btn.setAttribute("aria-pressed", time === selectedSlot ? "true" : "false");
      if (isBusy(date, time)) {
        btn.disabled = true;
        btn.title = "Слот занят";
      }
      btn.addEventListener("click", function () {
        selectedSlot = time;
        slotHint.textContent = "Выбрано: " + prettyDate(date) + ", " + time + ".";
        renderSlots();
      });
      slotsBox.appendChild(btn);
    });
    if (selectedSlot && isBusy(date, selectedSlot)) selectedSlot = null;
    if (!selectedSlot) slotHint.textContent = "Выберите время записи.";
  }

  function renderMine() {
    var mine = sorted(bookings.filter(function (b) { return b.mine; }));
    mineCnt.textContent = String(mine.length);
    mineEmpty.hidden = mine.length > 0;
    mineList.innerHTML = "";
    mine.forEach(function (b) {
      var li = document.createElement("li");
      li.className = "mine-item";
      li.innerHTML =
        '<span class="when">' + esc(prettyDate(b.date)) + ", " + esc(b.time) + "</span>" +
        "<span>" + esc(serviceById(b.serviceId).name) + "</span>" +
        "<span>" + esc(b.car) + "</span>" +
        '<span class="code">' + esc(b.code) + "</span>" +
        '<span class="' + statusClass(b.status) + '">' + esc(b.status) + "</span>" +
        '<button class="btn btn-small btn-outline" type="button" data-cancel="' + esc(b.id) + '">Отменить</button>';
      mineList.appendChild(li);
    });
  }

  function renderAdmin() {
    var all = sorted(bookings);
    adminList.innerHTML = "";
    all.forEach(function (b) {
      var row = document.createElement("div");
      row.className = "admin-row";
      var options = STATUSES.map(function (s) {
        return '<option value="' + esc(s) + '"' + (s === b.status ? " selected" : "") + ">" + esc(s) + "</option>";
      }).join("");
      row.innerHTML =
        '<span class="when">' + esc(prettyDate(b.date)) + "<br>" + esc(b.time) + "</span>" +
        "<span>" + esc(serviceById(b.serviceId).name) + "<br>" + esc(b.code) + "</span>" +
        '<span class="who">' + esc(b.name) + "<br>" + esc(b.car) + "<br>" + esc(b.phone) + "</span>" +
        '<select data-status-for="' + esc(b.id) + '" aria-label="Статус записи ' + esc(b.code) + '">' + options + "</select>" +
        '<button class="row-del" type="button" data-del="' + esc(b.id) + '">Удалить</button>';
      adminList.appendChild(row);
    });

    shopList.innerHTML = "";
    all.filter(function (b) { return b.status !== "Готово"; }).forEach(function (b) {
      var card = document.createElement("div");
      card.className = "shop-card";
      card.innerHTML =
        '<div class="when">' + esc(b.time) + "</div>" +
        '<div class="car">' + esc(b.car) + "</div>" +
        "<p>" + esc(serviceById(b.serviceId).name) + "<br>" + esc(prettyDate(b.date)) + "</p>" +
        '<span class="' + statusClass(b.status) + '">' + esc(b.status) + "</span>";
      shopList.appendChild(card);
    });
    if (!shopList.children.length) {
      shopList.innerHTML = '<div class="shop-card"><p>Активных записей нет.</p></div>';
    }
  }

  function renderAll() {
    renderSlots();
    renderMine();
    renderAdmin();
  }

  function showError(text) {
    errorBox.textContent = text;
    errorBox.hidden = false;
  }
  function hideError() {
    errorBox.hidden = true;
    errorBox.textContent = "";
  }

  function makeCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = "";
    for (var i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return "AK8-" + out;
  }

  function initSelect() {
    select.innerHTML = "";
    SERVICES.forEach(function (s) {
      var opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name + " (" + s.price + ")";
      select.appendChild(opt);
    });
  }

  function initDate() {
    dateInput.min = dayStr(0);
    dateInput.max = dayStr(21);
    dateInput.value = dayStr(1);
  }

  // карточки услуг ведут в форму
  document.querySelectorAll("[data-book-service]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      select.value = btn.getAttribute("data-book-service");
      document.getElementById("book").scrollIntoView();
      dateInput.focus({ preventScroll: true });
    });
  });

  select.addEventListener("change", hideError);
  dateInput.addEventListener("change", function () {
    selectedSlot = null;
    hideError();
    renderSlots();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideError();
    successBox.hidden = true;

    var name = document.getElementById("clientName").value.trim();
    var phone = document.getElementById("clientPhone").value.trim();
    var car = document.getElementById("clientCar").value.trim();
    var digits = phone.replace(/\D/g, "");

    if (!dateInput.value || dateInput.value < dayStr(0)) { showError("Выберите дату не раньше сегодняшней."); return; }
    if (!selectedSlot) { showError("Выберите свободное время записи."); return; }
    if (name.length < 2) { showError("Напишите ваше имя, чтобы администратор встретил по имени."); return; }
    if (digits.length < 10) { showError("Проверьте телефон: нужно минимум 10 цифр."); return; }
    if (car.length < 2) { showError("Напишите автомобиль, чтобы поднять его в базе и подготовить подъёмник."); return; }
    if (isBusy(dateInput.value, selectedSlot)) {
      showError("Этот слот только что заняли. Выберите другое время.");
      selectedSlot = null;
      renderSlots();
      return;
    }

    var record = {
      id: "r" + Date.now().toString(36),
      code: makeCode(),
      serviceId: select.value,
      date: dateInput.value,
      time: selectedSlot,
      name: name,
      phone: phone,
      car: car,
      status: "Новая",
      mine: true
    };
    bookings.push(record);
    save();
    renderAll();

    document.getElementById("successCode").textContent = record.code;
    var svc = serviceById(record.serviceId);
    document.getElementById("successList").innerHTML =
      "<li>" + esc(svc.name) + " (" + esc(svc.price) + ")</li>" +
      "<li>" + esc(prettyDate(record.date)) + ", " + esc(record.time) + "</li>" +
      "<li>" + esc(record.car) + " для " + esc(record.name) + "</li>";
    successBox.hidden = false;
    successBox.focus({ preventScroll: false });
    form.reset();
    initDate();
    selectedSlot = null;
    renderSlots();
  });

  document.getElementById("againBtn").addEventListener("click", function () {
    successBox.hidden = true;
    document.getElementById("book").scrollIntoView();
  });

  document.addEventListener("click", function (e) {
    var cancel = e.target.closest("[data-cancel]");
    if (cancel) {
      bookings = bookings.filter(function (b) { return b.id !== cancel.getAttribute("data-cancel"); });
      save();
      renderAll();
      return;
    }
    var del = e.target.closest("[data-del]");
    if (del) {
      bookings = bookings.filter(function (b) { return b.id !== del.getAttribute("data-del"); });
      save();
      renderAll();
    }
  });

  document.addEventListener("change", function (e) {
    var sel = e.target.closest("[data-status-for]");
    if (!sel) return;
    var id = sel.getAttribute("data-status-for");
    bookings.forEach(function (b) { if (b.id === id) b.status = sel.value; });
    save();
    renderMine();
    renderAdmin();
  });

  function setTab(shop) {
    tabAdmin.classList.toggle("is-on", !shop);
    tabShop.classList.toggle("is-on", shop);
    tabAdmin.setAttribute("aria-pressed", String(!shop));
    tabShop.setAttribute("aria-pressed", String(shop));
    adminList.hidden = shop;
    shopList.hidden = !shop;
  }
  tabAdmin.addEventListener("click", function () { setTab(false); });
  tabShop.addEventListener("click", function () { setTab(true); });

  load();
  initSelect();
  initDate();
  renderAll();
})();
