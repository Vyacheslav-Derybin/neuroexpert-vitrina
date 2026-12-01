/**
 * Связка аватара и движка: состояния, субтитры, уровни, кнопки.
 * Подключается на витрине после agent.js и scenario.js.
 */

import { VoiceAgent } from "./agent.js";
import { AGENT, RELAY_READY, RELAY_URL } from "./scenario.js";

const BAR_COUNT = 9;
const STATE_TEXT = {
  idle: "Нажмите «Говорить» — агент ответит голосом.",
  connecting: "Подключаю микрофон и открываю сессию…",
  live: "Слушаю вас. Говорите — можно перебивать.",
};

function mount(root, agent) {
  root.innerHTML = `
    <div class="va-orb">
      <svg viewBox="0 0 104 104" aria-hidden="true">
        <circle class="ring" cx="52" cy="52" r="48"></circle>
        <circle class="pulse" cx="52" cy="52" r="48" style="--dash:${2 * Math.PI * 48}"></circle>
      </svg>
      <div class="mono">ВД</div>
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
      <p class="va-note">
        Голос обрабатывается моделью PolyAI и остаётся на этой странице: запись не сохраняется.
        Ассистент честно говорит, что он — ассистент.
      </p>
    </div>`;
  return {
    status: root.querySelector('[data-role="status"]'),
    error: root.querySelector('[data-role="error"]'),
    lines: root.querySelector('[data-role="lines"]'),
    start: root.querySelector('[data-role="start"]'),
    mute: root.querySelector('[data-role="mute"]'),
    stop: root.querySelector('[data-role="stop"]'),
    bars: [...root.querySelectorAll(".bars i")],
    pulse: root.querySelector(".pulse"),
    dash: 2 * Math.PI * 48,
  };
}

export function initVoiceAgent(root) {
  if (!root) return;

  // Пока релей не отдан в эксплуатацию, кнопку не показываем: об ошибке
  // посетитель узнавать не должен.
  if (!RELAY_READY) {
    root.innerHTML = `
      <div class="va-orb" aria-hidden="true">
        <svg viewBox="0 0 104 104"><circle class="ring" cx="52" cy="52" r="48"></circle></svg>
        <div class="mono">ВД</div>
      </div>
      <div class="va-body">
        <p class="va-title"><span class="va-dot"></span>${AGENT.name}</p>
        <p class="va-status">Голосового ассистента подключаем — до конца недели
        отвечать голосом. Пока написать: Telegram и почта ниже.</p>
      </div>`;
    root.dataset.state = "idle";
    return;
  }

  const ui = mount(root);

  let muted = false;
  // Завершённые реплики и текущая, которая ещё печатается: иначе ответы
  // склеиваются в одну строку без разделения на ходы.
  let agentTurns = [];
  let agentStream = "";
  let userStream = "";

  const agent = new VoiceAgent({
    scenario: AGENT,
    relayUrl: RELAY_URL,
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

  ui.start.addEventListener("click", () => {
    ui.error.hidden = true;
    agentTurns = []; agentStream = "";
    userStream = "";
    renderLines();
    agent.start();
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
}