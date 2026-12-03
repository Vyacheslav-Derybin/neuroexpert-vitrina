/* Голосовой агент «Ивановы».
   - знает цены, адреса, расписание, пакеты, FAQ (собирает со страницы/кρига);
   - голос: выбор из доступных ru-голосов, рейтинг «естественности» (Web Speech API);
   - ЗАПИСЬ ГОЛОСОМ: услуга → студия → дата → время → имя → телефон → код заявки.
   Без сервера и ключей. Мост записи: window.IVN_BOOK (основной скрипт).
*/
(function () {
  "use strict";

  var DATA = window.IVN_AGENT_DATA || {
    services: [
      { id: "docs", title: "Фото на документы", price: 600 },
      { id: "gc", title: "Фото для грин-карты", price: 1000 },
      { id: "bp", title: "Бизнес-портрет", price: 1500 }
    ],
    locations: [
      { id: "s1", title: "Студёная, 35А", address: "этаж 2, офис 24", phone: "+7 951 915-77-66" },
      { id: "s2", title: "Звездинка, 9", address: "", phone: "+7 951 915-77-55" }
    ],
    slots: ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
    faq: []
  };

  var $ = function (id) { return document.getElementById(id); };
  var rub = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/, " ") + " ₽"; };

  /* ---------- голос ---------- */
  var voicePool = [];
  var chosenVoice = null;
  var speechOff = false;
  try { chosenVoice = localStorage.getItem("ivn.voice") || null; } catch (e) {}
  try { speechOff = localStorage.getItem("ivn.voice.off") === "1"; } catch (e) {}

  function scoreVoice(v) {
    var n = (v.name || "").toLowerCase();
    var lang = (v.lang || "").toLowerCase();
    if (lang.indexOf("ru") !== 0) return -1;
    var s = 0;
    if (n.indexOf("natural") >= 0) s += 60;
    if (n.indexOf("wavenet") >= 0) s += 50;
    if (n.indexOf("premium") >= 0) s += 45;
    if (n.indexOf("google") >= 0) s += 40;
    if (n.indexOf("neural") >= 0) s += 40;
    if (n.indexOf("yandex") >= 0) s += 25;
    if (n.indexOf("microsoft") >= 0) s += 20;
    // на Windows доступны только системные SAPI; Павел спокойнее Ирины
    if (/svetlana|dariya|milena|elena|anna|alena|алиса|alёна/.test(n)) s += 18;
    if (/natural|neural|google|wavenet|premium/.test(n)) s += 20;
    if (/pavel|павел/.test(n)) s += 12;
    if (/irina|ирина/.test(n)) s += 4;
    if (v.localService) s -= 2;
    return s;
  }

  function loadVoices() {
    if (!("speechSynthesis" in window)) return [];
    var all = window.speechSynthesis.getVoices() || [];
    voicePool = all.filter(function (v) { return scoreVoice(v) >= 0; });
    voicePool.sort(function (a, b) { return scoreVoice(b) - scoreVoice(a); });
    return voicePool;
  }

  function pickVoice() {
    var list = voicePool.length ? voicePool : loadVoices();
    if (!list.length) return null;
    if (chosenVoice) {
      var f = list.filter(function (v) { return v.name === chosenVoice; })[0];
      if (f) return f;
    }
    return list[0];
  }

  var _netAudio = null;
  function speakNet(text) {
    if (!window.IVN_TTS_URL) return false;
    stopSpeak();
    fetch(window.IVN_TTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text })
    }).then(function (r) {
      if (!r.ok) throw new Error("tts " + r.status);
      return r.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = new Audio(url);
      _netAudio = a;
      a.onended = function () { URL.revokeObjectURL(url); _netAudio = null; };
      a.play().catch(function () {});
    }).catch(function () {
      speakBrowser(text);   // сеть отвалилась — говорим браузерным голосом
    });
    return true;
  }

  function speakBrowser(text) {
    if (!("speechSynthesis" in window) || speechOff) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ru-RU";
      var v = pickVoice();
      if (v) u.voice = v;
      var n = v ? (v.name || "").toLowerCase() : "";
      var natural = /natural|neural|google|wavenet|premium|yandex/.test(n);
      u.rate = natural ? 1.0 : 0.95;
      u.pitch = natural ? 1.0 : 0.96;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function stopSpeak() {
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    if (_netAudio) { try { _netAudio.pause(); } catch (e) {} _netAudio = null; }
  }

  function engineLabel() {
    var el = document.querySelector(".va-hint");
    if (el) {
      el.textContent = window.IVN_TTS_URL
        ? "Голос: студийный (сеть), ru-RU. Запись: скажите «записаться»."
        : "Голос: браузерный (выбор в списке). Запись: скажите «записаться».";
    }
  }

  function speak(text) {
    engineLabel();
    if (speechOff) return;
    if (window.IVN_TTS_URL) { speakNet(text); return; }
    speakBrowser(text);
  }

  /* ---------- прочее ---------- */
  function esc(s) {
    var A = "&";
    var ENT = {};
    "&<>\"'".split("").forEach(function (ch) { ENT[ch] = A + { "&": "amp", "<": "lt", ">": "gt", '"': "quot", "'": "#39" }[ch] + ";"; });
    return String(s).replace(/[&<>"']/g, function (c) { return ENT[c] || c; });
  }

  function say(plain) {
    var log = $("va-log");
    var d = document.createElement("div");
    d.className = "m bot";
    d.textContent = plain;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    speak(plain);
  }

  function userSay(text) {
    var log = $("va-log");
    var d = document.createElement("div");
    d.className = "m user";
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }

  function quickChips(items, onPick) {
    var log = $("va-log");
    var row = document.createElement("div");
    row.className = "va-chips";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip sm";
      b.textContent = it.label;
      b.addEventListener("click", function () {
        row.remove();
        onPick(it.value);
      });
      row.appendChild(b);
    });
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  /* ---------- диалог записи ---------- */
  var book = null;

  function startBooking(text) {
    var svcs = (window.IVN_BOOK ? window.IVN_BOOK.services() : DATA.services);
    book = { step: "svc", data: {} };
    var t = (text || "").toLowerCase();
    if (/грин/.test(t)) book.data.svc = "gc";
    else if (/докум|паспорт|виза|загран/.test(t)) book.data.svc = "docs";
    else if (/портрет|бизнес/.test(t)) book.data.svc = "bp";
    say("Отлично, запишу. Сначала услуга — что снимаем?");
    quickChips(svcs.map(function (s) { return { label: s.title + " — " + rub(s.price), value: s.id }; }), function (v) {
      userSay(svcs.filter(function (s) { return s.id === v; })[0].title);
      book.data.svc = v;
      askLocation();
    });
    if (book.data.svc) {
      var pick = svcs.filter(function (s) { return s.id === book.data.svc; })[0];
      if (pick) { say(pick.title + " — " + rub(pick.price) + ". В какую студию?"); askLocation(); }
    }
  }

  function askLocation() {
    var locs = (window.IVN_BOOK ? window.IVN_BOOK.locations() : DATA.locations);
    book.step = "loc";
    say("В какую студию?");
    quickChips(locs.map(function (l) { return { label: l.title, value: l.id }; }), function (v) {
      userSay(locs.filter(function (l) { return l.id === v; })[0].title);
      book.data.loc = v;
      askDate();
    });
  }

  function askDate() {
    book.step = "date";
    say("На какую дату? Скажите «завтра», «послезавтра» или число — например, «десятое декабря». Либо выберите:");
    quickChips([
      { label: "Завтра", value: "+1" },
      { label: "Послезавтра", value: "+2" }
    ], function (v) {
      var d = new Date(Date.now() + 86400000 * parseInt(v.slice(1), 10));
      var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      userSay(iso === dateIso(1) ? "завтра" : "послезавтра");
      book.data.date = iso;
      askTime();
    });
  }

  function dateIso(offset) {
    var d = new Date(Date.now() + 86400000 * (offset || 0));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  var MONTHS = { "января": 1, "февраля": 2, "марта": 3, "апреля": 4, "мая": 5, "июня": 6, "июля": 7, "августа": 8, "сентября": 9, "октября": 10, "ноября": 11, "декабря": 12 };
  var DAYS = { "первое": 1, "второе": 2, "третье": 3, "четвёртое": 4, "четвертое": 4, "пятое": 5, "шестое": 6, "седьмое": 7, "восьмое": 8, "девятое": 9, "десятое": 10, "одиннадцатое": 11, "двенадцатое": 12, "тринадцатое": 13, "четырнадцатое": 14, "пятнадцатое": 15, "шестнадцатое": 16, "семнадцатое": 17, "восемнадцатое": 18, "девятнадцатое": 19, "двадцатое": 20 };

  function parseDate(text) {
    var t = text.toLowerCase().replace(/[.,!?]/g, " ");
    if (t.indexOf("послезавтра") >= 0) return dateIso(2);
    if (t.indexOf("завтра") >= 0) return dateIso(1);
    if (t.indexOf("сегодня") >= 0) return dateIso(0);
    var now = new Date();
    // «10 декабря» или «десятое декабря»
    var m = t.match(/(\d{1,2})\s*(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/);
    if (!m) {
      for (var w in DAYS) {
        if (t.indexOf(w) >= 0) {
          for (var mm in MONTHS) {
            if (t.indexOf(mm) >= 0) {
              var y = now.getFullYear();
              var d = new Date(y, MONTHS[mm] - 1, DAYS[w]);
              if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = new Date(y + 1, MONTHS[mm] - 1, DAYS[w]);
              return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
            }
          }
        }
      }
      return null;
    }
    var mon = MONTHS[t.match(/(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/)[1]];
    var y = now.getFullYear();
    var dd = new Date(y, mon - 1, parseInt(m[1], 10));
    if (dd < new Date(now.getFullYear(), now.getMonth(), now.getDate())) dd = new Date(y + 1, mon - 1, parseInt(m[1], 10));
    return dd.getFullYear() + "-" + String(dd.getMonth() + 1).padStart(2, "0") + "-" + String(dd.getDate()).padStart(2, "0");
  }

  function askTime() {
    book.step = "time";
    var slots = (window.IVN_BOOK ? window.IVN_BOOK.slots() : DATA.slots);
    var free = slots;
    if (window.IVN_BOOK && window.IVN_BOOK.taken) {
      window.IVN_BOOK.taken(book.data.date, book.data.loc).then(function (taken) {
        free = slots.filter(function (s) { return taken.indexOf(s) < 0; });
        sayTimeOptions(free);
      });
      return;
    }
    sayTimeOptions(free);
  }

  function sayTimeOptions(free) {
    if (!free.length) { say("На эту дату свободных слотов нет — скажите другую дату."); book.step = "date"; return; }
    say("Свободное время — выберите или скажите:");
    quickChips(free.map(function (s) { return { label: s, value: s }; }), function (v) {
      userSay(v);
      book.data.time = v;
      askName();
    });
  }

  function askName() {
    book.step = "name";
    say("Как к вам обращаться? Напишите имя.");
    $("va-in").focus();
  }

  function askPhone() {
    book.step = "phone";
    say("Телефон для связи — на него придёт подтверждение.");
    $("va-in").focus();
  }

  function finishBooking() {
    var d = book.data;
    say("Проверяю заявку: " + (d.svcTitle || "") + ", " + (d.locTitle || "") + ", " + ((window.IVN_BOOK ? window.IVN_BOOK.fmtDay(d.date) : d.date)) + " в " + d.time + ". Оформляю.");
    window.IVN_BOOK.submit({
      svc: d.svc, loc: d.loc, date: d.date, time: d.time,
      name: d.name, phone: d.phone, comment: "голосовая заявка"
    }).then(function (code) {
      book = null;
      say("Готово! Код заявки " + code + " — по нему вы найдёте запись в «Мои записи» и сможете отменить. Записала, ждём вас!");
    }).catch(function (e) {
      book = null;
      say("Не получилось оформить: " + (e && e.message ? e.message : "ошибка") + ". Попробуйте через форму ниже или позвоните +7 951 915-77-66.");
    });
  }

  /* ---------- ответы (вне записи) ---------- */
  function answer(q) {
    var t = q.toLowerCase().replace(/[?!.,]+/g, " ").trim();
    var has = function (w) { return t.indexOf(w) >= 0; };

    if (book) { return null; }   // идёт диалог записи — обрабатывает хендлер

    if (/^(привет|здравств|добрый|хай|hello)/.test(t)) {
      return "Привет! Я голосовой помощник фотостудии Ивановых. Спросите цены, адреса, расписание — или скажите «записаться», и я запишу голосом.";
    }
    if (/запис(аться|ите|и|ь)|оформ(ить|ите) запись|хочу записаться|давай запиш/.test(t)) {
      startBooking(t); return null;
    }
    if (/^(да|ага|конечно|давай|хочу|запишите|оформите|подтверждаю)\b/.test(t)) {
      startBooking(t); return null;
    }
    if (has("цен") || has("стоим") || has("сколько") || has("прайс")) {
      return "Наши цены: " + DATA.services.map(function (x) { return x.title + " — " + rub(x.price); }).join("; ") + ".";
    }
    if (/докум/.test(t)) return "Фото на документы — " + rub(DATA.services[0].price) + ". Паспорт, виза, загранпаспорт, печать и цифровой файл. Записаться?";
    if (/грин/.test(t)) return "Фото для грин-карты — " + rub(DATA.services[1].price) + ", формат по стандарту лотереи. Записаться?";
    if (/портрет|бизнес/.test(t)) return "Бизнес-портрет — " + rub(DATA.services[2].price) + ", для резюме и соцсетей. Записаться?";
    if (/адрес|где|находит|студия|студии/.test(t)) {
      return DATA.locations.map(function (l) { return l.title + (l.address ? " (" + l.address + ")" : "") + ", телефон " + l.phone; }).join(". ") + ".";
    }
    if (/телефон|связаться|позвон/.test(t)) return DATA.locations.map(function (l) { return l.title + " — " + l.phone; }).join("; ") + ".";
    if (/время|когда|распис|слот|график/.test(t)) return "Записываем с " + DATA.slots[0] + " до " + DATA.slots[DATA.slots.length - 1] + ", слот каждый час. Выберите дату и время на сайте.";
    if (/оплат|предоплат|карт|налич/.test(t)) return "Оплата в студии в день съёмки, предоплаты на сайте нет.";
    if (/отзыв|рейтинг|оценк/.test(t)) return "Рейтинг 5.0 — 643 отзыва и 136 оценок, награда «Хорошее место 2026».";
    if (/отмен/.test(t)) {
      setTimeout(function () { var o = document.getElementById("orders"); if (o) o.scrollIntoView({ behavior: "smooth", block: "start" }); }, 400);
      return "Раздел «Мои записи» — там кнопка «Отменить» по коду заявки.";
    }
    if (/пакет|комплект/.test(t)) {
      var packs = [{ title: "Документы + грин-карта", price: 1600 }, { title: "Все три услуги", price: 3100 }];
      return "Пакеты (демо): " + packs.map(function (x) { return x.title + " — " + rub(x.price); }).join("; ") + ".";
    }
    for (var i = 0; i < DATA.faq.length; i++) {
      if (DATA.faq[i].match.some(function (w) { return t.indexOf(w) >= 0; })) return DATA.faq[i].a;
    }
    return "Не понял. Спросите про цены, адреса, расписание, пакеты, оплату, отзывы — или скажите «записаться».";
  }

  function handle(text) {
    userSay(text);
    var direct = answer(text);
    if (direct) { say(direct); return; }
    if (!book) return;

    var v = text.trim();
    if (book.step === "svc") {
      var sid = /грин/.test(v.toLowerCase()) ? "gc" : /докум|паспорт|виза|загран/.test(v.toLowerCase()) ? "docs" : /портрет|бизнес/.test(v.toLowerCase()) ? "bp" : "";
      if (!sid) { say("Не разобрал услугу. Нажмите кнопку или скажите: документы, грин-карта или портрет."); return; }
      book.data.svc = sid;
      askLocation();
      return;
    }
    if (book.step === "loc") {
      var lid = /звезд/.test(v.toLowerCase()) ? "s2" : /студ/.test(v.toLowerCase()) ? "s1" : "";
      if (!lid) { say("Выберите студию: Студёная, 35А или Звездинка, 9."); return; }
      book.data.loc = lid;
      askDate();
      return;
    }
    if (book.step === "date") {
      var iso = parseDate(v);
      if (!iso) { say("Не разобрал дату. Скажите «завтра», «послезавтра» или число с месяцем — например, «10 декабря»."); return; }
      book.data.date = iso;
      askTime();
      return;
    }
    if (book.step === "name") {
      if (v.length < 2) { say("Имя слишком короткое — напишите, как к вам обращаться."); return; }
      book.data.name = v;
      askPhone();
      return;
    }
    if (book.step === "phone") {
      var digits = v.replace(/\D/g, "");
      if (digits.length < 10) { say("Нужен телефон из 10 цифр, например +7 951 915-77-66."); return; }
      book.data.phone = v;
      var svcs = window.IVN_BOOK.services();
      var locs = window.IVN_BOOK.locations();
      book.data.svcTitle = (svcs.filter(function (s) { return s.id === book.data.svc; })[0] || {}).title;
      book.data.locTitle = (locs.filter(function (l) { return l.id === book.data.loc; })[0] || {}).title;
      // время могло прийти текстом вместо чипса
      if (!book.data.time) {
        var slots = window.IVN_BOOK.slots();
        var found = slots.filter(function (s) { return v.indexOf(s.slice(0, 2)) >= 0; })[0];
        if (found) book.data.time = found;
      }
      if (!book.data.time) { say("На какое время? Нажмите слот или скажите, например «в двенадцать»."); book.step = "time"; askTime(); return; }
      finishBooking();
      return;
    }
    if (book.step === "time") {
      var slots2 = window.IVN_BOOK.slots();
      var hit = slots2.filter(function (s) { return v.indexOf(s) >= 0 || v.replace(/[^\d]/g, "").slice(0, 2) === s.slice(0, 2); })[0];
      if (!hit) { say("Выберите время кнопкой или скажите слот, например «в тринадцать ноль-ноль»."); return; }
      book.data.time = hit;
      askName();
      return;
    }
  }

  function ask(q) {
    handle(q);
  }

  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ---------- UI ---------- */
  function voiceLabel(v) {
    var n = (v.name || "");
    var pretty = n.replace(/Microsoft |Google /, "").replace(/ - Russian \(Russia\)/, "");
    var kind = /natural|neural/i.test(n) ? " · нейро" : (v.localService ? " · локальный" : " · сеть");
    return pretty + kind;
  }

  function syncMute() {
    var m = $("va-mute");
    if (!m) return;
    m.textContent = speechOff ? "🔈" : "🔊";
    m.title = speechOff ? "Включить озвучку" : "Выключить озвучку";
    m.setAttribute("aria-label", m.title);
  }

  function voiceOptions() {
    var list = loadVoices();
    var box = $("va-voice");
    if (!list.length) {
      var o = document.createElement("option");
      o.textContent = "голос браузера по умолчанию";
      o.value = "";
      box.appendChild(o);
      return;
    }
    list.slice(0, 8).forEach(function (v) {
      var o = document.createElement("option");
      o.value = v.name;
      o.textContent = voiceLabel(v);
      box.appendChild(o);
    });
    box.value = (pickVoice() || {}).name || "";
    box.onchange = function () {
      chosenVoice = box.value || null;
      try { localStorage.setItem("ivn.voice", chosenVoice || ""); } catch (e) {}
      speechOff = false;
      try { localStorage.setItem("ivn.voice.off", ""); } catch (e) {}
      syncMute();
      speak("Так слышно?");
    };
    if (!window.__vaVoicesBound) {
      window.__vaVoicesBound = true;
      window.speechSynthesis.onvoiceschanged = function () {
        if ($("va-voice").options.length <= 1) voiceOptions();
      };
    }
    syncMute();
  }

  function ui() {
    var btn = document.createElement("button");
    btn.id = "va-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", "Голосовой помощник");
    btn.title = "Голосовой помощник";
    btn.innerHTML = '<span class="orb"></span>';

    var panel = document.createElement("div");
    panel.id = "va-panel";
    panel.innerHTML =
      '<div class="va-head"><div><b>Голосовой агент</b><small>Ивановы · знает цены · запишет голосом</small></div>' +
      '<button class="va-x" type="button" aria-label="Закрыть">✕</button></div>' +
      '<div class="va-voicebar"><span>Голос:</span><select id="va-voice" aria-label="Голос"></select>' +
      '<button id="va-mute" class="va-mute" type="button" aria-label="Выключить озвучку" title="Выключить озвучку">🔊</button></div>' +
      '<div id="va-log"></div>' +
      '<div class="va-foot">' +
      '<input id="va-in" type="text" placeholder="напишите или нажмите микрофон" aria-label="Сообщение">' +
      '<button id="va-mic" class="va-mic" type="button" aria-label="Голосом">🎙</button></div>' +
      '<div class="va-hint">Голос: Chrome / Edge, ru-RU. Запись: скажите «записаться» — выберем услугу, студию, дату и время.</div>';

    document.body.appendChild(btn);
    document.body.appendChild(panel);

    btn.addEventListener("click", function () {
      panel.classList.toggle("open");
      if (panel.classList.contains("open")) {
        if (!$("va-log").children.length) {
          say("Голосовой помощник студии Ивановых. Спросите цены, адреса, расписание — или скажите «записаться».");
        }
        voiceOptions();
        $("va-in").focus();
      }
    });
    panel.querySelector(".va-x").addEventListener("click", function () { panel.classList.remove("open"); });

    function send() {
      var i = $("va-in");
      var v = i.value.trim();
      if (!v) return;
      i.value = "";
      ask(v);
    }
    $("va-in").addEventListener("keydown", function (e) { if (e.key === "Enter") send(); });

    var mute = $("va-mute");
    if (mute) {
      mute.addEventListener("click", function () {
        speechOff = !speechOff;
        try { localStorage.setItem("ivn.voice.off", speechOff ? "1" : ""); } catch (e) {}
        stopSpeak();
        syncMute();
        if (!speechOff) speak("Озвучка включена.");
      });
      syncMute();
    }

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var mic = $("va-mic");
    if (!SR) { mic.classList.add("va-nosr"); mic.title = "распознавание недоступно"; return; }
    var rec = new SR();
    rec.lang = "ru-RU";
    rec.interimResults = false;
    rec.continuous = false;
    var on = false;
    mic.addEventListener("click", function () {
      if (on) { rec.stop(); return; }
      try { rec.start(); on = true; mic.classList.add("on"); btn.classList.add("listening"); mic.textContent = "●"; } catch (e) {}
    });
    rec.onresult = function (e) {
      var t = e.results[0][0].transcript;
      if (t) { $("va-in").value = t; send(); }
    };
    function off() {
      on = false;
      mic.classList.remove("on");
      btn.classList.remove("listening");
      mic.textContent = "🎙";
    }
    rec.onend = off;
    rec.onerror = function (e) {
      off();
      if (e.error === "not-allowed") say("Доступ к микрофону запрещён — напишите текстом.");
    };
  }

  function harvest() {
    if (window.IVN_AGENT_DATA && window.IVN_AGENT_DATA.__harvested) return;
    document.querySelectorAll("#priceGrid .sum").forEach(function (sum) {
      var li = sum.closest("[data-service]");
      if (!li) return;
      var id = li.getAttribute("data-service");
      var svc = DATA.services.filter(function (x) { return x.id === id; })[0];
      if (svc) svc.price = parseInt(sum.textContent.replace(/\D/g, ""), 10) || svc.price;
    });
    var faq = [];
    document.querySelectorAll(".faq details").forEach(function (d) {
      var s = d.querySelector("summary");
      var p = d.querySelector("p, div");
      if (s && p) {
        var q = s.textContent.trim().toLowerCase();
        var m = q.replace(/[?!.]/g, "").split(/\s+/).filter(function (w) { return w.length > 3; });
        faq.push({ q: s.textContent.trim(), a: p.textContent.trim(), match: m.slice(0, 4) });
      }
    });
    DATA.faq = faq;
    DATA.__harvested = true;
    window.IVN_AGENT_DATA = DATA;
  }

  function init() {
    harvest();
    ui();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();