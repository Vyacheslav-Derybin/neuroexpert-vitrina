/**
 * Связка аватара и движка: состояния, субтитры, уровни, кнопки.
 * Подключается на витрине после agent.js и scenario.js.
 */

import { VoiceAgent } from "./agent.js?v=14";
import { AGENT, RELAY_READY, RELAY_URL, LEAD_TOOL } from "./scenario.js?v=14";

const BAR_COUNT = 9;
const QUESTIONS = [
  "Сколько стоит сайт с онлайн-записью?",
  "Какие сроки запуска?",
  "Что такое демо до оплаты?",
  "Можно ли оставить заявку голосом?",
];
const STATE_TEXT = {
  idle: "Нажмите «Говорить» и спросите вслух — агент ответит. Примеры вопросов — ниже.",
  connecting: "Подключаю микрофон и открываю сессию…",
  live: "Слушаю вас. Говорите — можно перебивать.",
};

// Экранирование для шаблона mount: функции объявлены до вызова.
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&" + "amp;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;")
    .replace(/"/g, "&" + "quot;")
    .replace(/'/g, "&" + "#39;");
}

// Экранирование для шаблона mount: функция объявлена до её вызова.
function escapeAttr(s) {
  return String(s)
    .replace(/&/g, "&" + "amp;")
    .replace(/"/g, "&" + "quot;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;");
}

function mount(root, agent) {
  root.innerHTML = `
    <div class="va-orb">
      <svg viewBox="0 0 104 104" aria-hidden="true">
        <circle class="ring" cx="52" cy="52" r="48"></circle>
        <circle class="pulse" cx="52" cy="52" r="48" style="--dash:${2 * Math.PI * 48}"></circle>
      </svg>
      <img class="va-photo" src="/assets/voice-avatar.webp" alt="" width="104" height="104" decoding="async">
      <div class="bars">${Array.from({ length: BAR_COUNT }, () => "<i></i>").join("")}</div>
    </div>
    <div class="va-body">
      <p class="va-title"><span class="va-dot"></span>${AGENT.name}</p>
      <p class="va-status" data-role="status">${STATE_TEXT.idle}</p>
      <p class="va-error" data-role="error" hidden></p>
      <div class="va-lines" data-role="lines" aria-live="polite">
        <p class="va-hint">Здесь появятся реплики: агент и вы.</p>
      </div>
      <div class="va-controls">
        <button class="va-btn primary" data-role="start" type="button">Говорить</button>
        <button class="va-btn ghost" data-role="mute" type="button" disabled>Заглушить меня</button>
        <button class="va-btn ghost" data-role="stop" type="button" disabled>Завершить</button>
      </div>
      <div class="va-questions" data-role="questions">
        <span class="va-questions-label">Что спросить:</span>
        ${QUESTIONS.map((q) => `<button type="button" class="va-q" data-role="q" data-q="${escapeAttr(q)}">${escapeHtml(q)}</button>`).join("")}
      </div>
      <label class="va-voice" data-role="voice">
        <span>Голос:</span>
        <select data-role="voice-select" aria-label="Голос агента"></select>
        <small data-role="voice-note"></small>
      </label>
      <p class="va-note">
        Голос уходит на обработку в модель PolyAI и не сохраняется: запись разговора не
        ведётся. Если оставите заявку голосом — имя, контакт и задача придут Вячеславу
        в Telegram. <a href="/privacy.html">Подробно о данных</a>
      </p>
    </div>`;
  return {
    status: root.querySelector('[data-role="status"]'),
    error: root.querySelector('[data-role="error"]'),
    lines: root.querySelector('[data-role="lines"]'),
    start: root.querySelector('[data-role="start"]'),
    mute: root.querySelector('[data-role="mute"]'),
    stop: root.querySelector('[data-role="stop"]'),
    voiceBox: root.querySelector('[data-role="voice"]'),
    voiceSelect: root.querySelector('[data-role="voice-select"]'),
    voiceNote: root.querySelector('[data-role="voice-note"]'),
    bars: [...root.querySelectorAll(".bars i")],
    pulse: root.querySelector(".pulse"),
    dash: 2 * Math.PI * 48,
  };
}

/** Селектор голоса: список из scenario, выбор в localStorage. */
function mountVoices(ui, agent) {
  const list = (AGENT.voices || []).slice();
  if (!list.length || !ui.voiceSelect) return;
  let saved = "";
  try { saved = localStorage.getItem("ivn.vitrine.voice") || ""; } catch (_) {}
  list.forEach((v) => {
    const o = document.createElement("option");
    o.value = v.id;
    o.textContent = v.name;
    ui.voiceSelect.appendChild(o);
  });
  ui.voiceSelect.value = (saved && list.some((v) => v.id === saved) ? saved : AGENT.voice) || list[0].id;
  const paintNote = () => {
    const v = list.filter((x) => x.id === ui.voiceSelect.value)[0] || list[0];
    if (ui.voiceNote) ui.voiceNote.textContent = v.note || "";
  };
  paintNote();
  ui.voiceSelect.addEventListener("change", () => {
    agent.setVoice(ui.voiceSelect.value);
    try { localStorage.setItem("ivn.vitrine.voice", ui.voiceSelect.value); } catch (_) {}
    paintNote();
  });
}

export function initVoiceAgent(root) {
  if (!root) return;

  // Пока релей не отдан в эксплуатацию, кнопку не показываем: об ошибке
  // посетитель узнавать не должен.
  if (!RELAY_READY) {
    root.innerHTML = `
      <div class="va-orb" aria-hidden="true">
        <svg viewBox="0 0 104 104"><circle class="ring" cx="52" cy="52" r="48"></circle></svg>
        <img class="va-photo" src="/assets/voice-avatar.webp" alt="" width="104" height="104" decoding="async">
      </div>
      <div class="va-body">
        <p class="va-title"><span class="va-dot"></span>${AGENT.name}</p>
        <p class="va-status">Голосового ассистента подключаем — до конца недели
        отвечать голосом. Пока написать: Telegram и почта ниже.</p>
      </div>`;
    root.dataset.state = "idle";
    return;
  }

  let muted = false;
  // Завершённые реплики и текущая, которая ещё печатается: иначе ответы
  // склеиваются в одну строку без разделения на ходы.
  let agentTurns = [];
  let agentStream = "";
  let userStream = "";

  const agent = new VoiceAgent({
    scenario: AGENT,
    relayUrl: RELAY_URL,
    tools: [LEAD_TOOL],
    onToolCall: (call) => {
      if (call.name !== "save_request") {
        // Неизвестный инструмент: честно отвечаем, что не умеем.
        agent.sendToolResult(call.callId, JSON.stringify({ ok: false, error: "unknown_tool" }));
        return;
      }
      let args = {};
      try {
        args = JSON.parse(call.arguments || "{}");
      } catch (_) {
        args = {};
      }

      const lead = {
        name: (args.name || "").trim(),
        contact: (args.contact || "").trim(),
        task: (args.task || "").trim(),
        when: (args.when || "").trim(),
        page: location.href,
        ts: new Date().toISOString(),
      };

      const reply = (okText, failText) => {
        if (!lead.name || !lead.contact) {
          // Модель позвала инструмент без данных: просим уточнить.
          agent.sendToolResult(
            call.callId,
            JSON.stringify({ ok: false, error: "missing_contact" })
          );
          agentTurns.push(failText);
          agentStream = "";
          renderLines();
          return;
        }
        fetch("/realtime-relay-leads", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(lead),
        })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error("http " + r.status))))
          .then(() => {
            agent.sendToolResult(
              call.callId,
              JSON.stringify({ ok: true, saved: "Заявка сохранена" })
            );
            agentTurns.push(okText);
            agentStream = "";
            renderLines();
          })
          .catch(() => {
            agent.sendToolResult(
              call.callId,
              JSON.stringify({ ok: false, error: "save_failed" })
            );
            agentTurns.push(
              "Заявку не удалось сохранить автоматически — напишите, пожалуйста, в Telegram, Вячеслав ответит."
            );
            agentStream = "";
            renderLines();
          });
      };

      reply(
        `Записал: ${lead.name}${lead.contact ? ", " + lead.contact : ""}. Вячеслав свяжется.`,
        "Чтобы оставить заявку, нужно имя и контакт для связи."
      );
    },
    onState: (state) => {
      root.dataset.state = state;
      ui.status.textContent = STATE_TEXT[state] || "";
      ui.start.disabled = state !== "idle";
      ui.mute.disabled = state === "idle";
      ui.stop.disabled = state === "idle";
      ui.mute.textContent = muted ? "Включить микрофон" : "Заглушить меня";
      if (state === "idle") {
        ui.bars.forEach((b) => (b.style.height = "3px"));
        ui.pulse.style.strokeDashoffset = ui.dash;
      }
    },
    onLine: (line) => {
      if (line.boundary) {
        // Начался новый ответ: незакрытый буфер становится отдельной репликой.
        if (agentStream.trim()) agentTurns.push(agentStream.trim());
        agentStream = "";
        renderLines();
        return;
      }
      if (line.clear) {
        userStream = "";
        return;
      }
      if (line.who === "agent") {
        if (line.final) {
          // сервер присылает полный текст хода — он authoritative
          const full = (line.text || agentStream).trim();
          if (full) agentTurns.push(full);
          agentStream = "";
        } else if (line.text) {
          agentStream = joinText(agentStream, line.text);
        }
      } else {
        userStream = line.final ? (line.text || userStream).trim() : joinText(userStream, line.text);
      }
      renderLines();
    },
    onLevel: (level) => {
      // Уровень речи: полоски и дуга живы вместе с голосом.
      const heights = ui.bars.map((_, i) => {
        const wave = Math.sin((Date.now() / 220) + i * 0.9) * 0.5 + 0.5;
        const h = 3 + level * (10 + wave * 24) * (0.55 + (i % 3) * 0.22);
        return Math.min(34, h);
      });
      heights.forEach((h, i) => (ui.bars[i].style.height = h.toFixed(1) + "px"));
      ui.pulse.style.strokeDashoffset = (ui.dash * (1 - Math.min(1, level * 1.4))).toFixed(1);
    },
    onError: (err) => {
      ui.error.hidden = false;
      ui.error.textContent = err.message + " (код " + err.code + ")";
    },
  });

  const ui = mount(root, agent);
  mountVoices(ui, agent);

  // Склейка расшифровки: модель иногда отдаёт соседние фразы без пробела
  // между ними, и субтитры читаются как «слышите?Вы на линии?».
  // Ставим пробел только на границе предложений — это не рвёт слова.
  function joinText(base, add) {
    if (!base) return add;
    if (!add) return base;
    const needsSpace = /[.!?…:;]$/.test(base.trimEnd()) && !/^\s/.test(add);
    return base + (needsSpace ? " " : "") + add;
  }

  function renderLines() {
    const rows = [];
    for (const a of agentTurns.slice(-2)) {
      rows.push(`<p class="va-line agent"><b>Агент</b><span>${escapeHtml(a)}</span></p>`);
    }
    if (agentStream) {
      rows.push(`<p class="va-line agent"><b>Агент</b><span>${escapeHtml(agentStream)}</span></p>`);
    }
    if (userStream) {
      rows.push(`<p class="va-line user"><b>Вы</b><span>${escapeHtml(userStream)}</span></p>`);
    }
    if (!rows.length) {
      ui.lines.innerHTML = `<p class="va-hint">Здесь появятся реплики: агент и вы.</p>`;
      return;
    }
    ui.lines.innerHTML = rows.join("");
    ui.lines.scrollTop = ui.lines.scrollHeight;
  }

  // Сущности собираем из кусков: в одном литерале они не выживают.
  const AMP = "&" + "amp;";
  const LT = "&" + "lt;";
  const GT = "&" + "gt;";
  const QUOT = "&" + "quot;";
  const APOS = "&" + "#39;";

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, AMP)
      .replace(/</g, LT)
      .replace(/>/g, GT)
      .replace(/"/g, QUOT)
      .replace(/'/g, APOS);
  }

  function escapeAttr(s) {
    return String(s)
      .replace(/&/g, AMP)
      .replace(/"/g, QUOT)
      .replace(/</g, LT)
      .replace(/>/g, GT);
  }

  const startTalk = () => {
    ui.error.hidden = true;
    agentTurns = []; agentStream = "";
    userStream = "";
    renderLines();
    agent.start();
  };

  ui.start.addEventListener("click", startTalk);

  // Примеры вопросов: клик запускает разговор — дальше вопрос произносится вслух.
  root.querySelectorAll('[data-role="q"]').forEach((btn) => {
    btn.addEventListener("click", startTalk);
  });

  // Метки на странице ведут не просто к секции, а сразу запускают разговор:
  // посетителю не надо искать кнопку второй раз.
  document.querySelectorAll("[data-voice-start]").forEach((el) => {
    el.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const card = document.getElementById("voice-agent");
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("va-attract");
        setTimeout(() => card && card.classList.remove("va-attract"), 1600);
      }
      setTimeout(() => {
        ui.error.hidden = true;
        agentTurns = []; agentStream = "";
        userStream = "";
        renderLines();
        agent.start();
      }, 650);
    });
  });
  ui.stop.addEventListener("click", () => agent.stop());
  ui.mute.addEventListener("click", () => {
    muted = !muted;
    agent.mute(muted);
    ui.mute.textContent = muted ? "Включить микрофон" : "Заглушить меня";
  });

  root.dataset.state = "idle";

  // Уход со страницы или свёртывание вкладки: сессию закрываем сразу, иначе
  // на пробном тарифе её слот висит пять минут.
  const leave = () => {
    if (root.dataset.state === "live" || root.dataset.state === "connecting") agent.stop();
  };
  window.addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") leave();
  });
}