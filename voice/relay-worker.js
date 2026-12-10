/**
 * Голосовой релей витрины — Cloudflare Worker.
 *
 * Browser (ai-deryabin.ru)  →  wss://ai-deryabin.ru/realtime-relay   (без ключа)
 * Worker                    →  wss://api.studio.poly.ai/v1/realtime  (ключ только здесь)
 *
 * Зачем: документация PolyAI прямо запрещает держать ключ в браузере
 * ("anyone visiting your page can read it out of your JavaScript"),
 * а заголовок X-API-KEY на WebSocket бразер в принципе не может установить.
 *
 * Секреты (wrangler secret put POLY_API_KEY):
 *   POLY_API_KEY      — ключ из Dialog Studio → API Keys
 *   POLY_ALLOWED_ORIGIN — с каких origin пускаем, по умолчанию https://ai-deryabin.ru
 *   POLY_UPSTREAM     — адрес модели, по умолчанию wss://api.studio.poly.ai/v1/realtime
 */

const DEFAULT_UPSTREAM = "wss://api.studio.poly.ai/v1/realtime";
const DEFAULT_ORIGIN = "https://ai-deryabin.ru";
const USER_AGENT = "vitrina-voice-relay/1.0 (+ai-deryabin.ru)";
const MAX_SESSION_MS = 10 * 60 * 1000; // страховка: один разговор не больше 10 минут
const MAX_SESSIONS_PER_IP = 2; // потолок расходов: не больше двух разговоров с одного адреса
const activeSessions = new Map(); // ip -> число открытых разговоров

function reject(webSocket, code, reason) {
  try {
    webSocket.close(code, reason);
  } catch (_) {
    /* соединение уже могло закрыться */
  }
}

const LEAD_LIMIT_PER_HOUR = 30;
const leadHits = new Map(); // ip -> [час, счётчик]

/**
 * Заявка из разговора. Проверяем origin и частоту, шлём в Telegram.
 * Без TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID честно отвечаем, что не настроено:
 * клиент тогда просит написать в Telegram вручную.
 */
async function handleLead(request, env) {
  if (request.method !== "POST") {
    return json({ ok: false, error: "method" }, 405);
  }
  // Формы с чужих сайтов отсекаем сразу (вторая линия после проверки Origin).
  const ctype = (request.headers.get("content-type") || "").toLowerCase();
  if (ctype.startsWith("application/x-www-form-urlencoded") || ctype.startsWith("multipart/")) {
    return json({ ok: false, error: "content_type" }, 415);
  }
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > 8192) {
    return json({ ok: false, error: "too_large" }, 413);
  }
  const allowed = env.POLY_ALLOWED_ORIGIN || DEFAULT_ORIGIN;
  const origin = request.headers.get("Origin") || "";
  if (!allowed.split(",").map((s) => s.trim()).includes(origin)) {
    return json({ ok: false, error: "origin" }, 403);
  }

  const ip = request.headers.get("cf-connecting-ip") || "?";
  const hour = new Date().toISOString().slice(0, 13);
  const seen = leadHits.get(ip);
  if (!seen || seen[0] !== hour) {
    leadHits.set(ip, [hour, 1]);
  } else if (seen[1] >= LEAD_LIMIT_PER_HOUR) {
    return json({ ok: false, error: "rate_limit" }, 429);
  } else {
    seen[1] += 1;
  }
  if (leadHits.size > 500) leadHits.clear();

  let lead;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return json({ ok: false, error: "too_large" }, 413);
    lead = JSON.parse(raw);
  } catch (_) {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  if (!lead || typeof lead !== "object") {
    return json({ ok: false, error: "bad_json" }, 400);
  }

  const name = String(lead.name || "").trim().slice(0, 120);
  const contact = String(lead.contact || "").trim().slice(0, 200);
  const task = String(lead.task || "").trim().slice(0, 2000);
  const when = String(lead.when || "").trim().slice(0, 200);
  const page = String(lead.page || "").trim().slice(0, 300);

  if (!name || !contact) {
    return json({ ok: false, error: "missing_fields" }, 400);
  }

  const token = env.TELEGRAM_BOT_TOKEN;
  const chat = env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    return json({ ok: false, error: "not_configured" }, 503);
  }

  const text = [
    "<b>Заявка с витрины</b> (голосовой ассистент)",
    "",
    `Имя: ${escapeHtml(name)}`,
    `Контакт: ${escapeHtml(contact)}`,
    `Задача: ${escapeHtml(task || "—")}`,
    when ? `Когда: ${escapeHtml(when)}` : "",
    page ? `Страница: ${escapeHtml(page)}` : "",
    new Date().toLocaleString("ru-RU", { timeZone: "Europe/Moscow" }) + " МСК",
  ].filter(Boolean).join("\n");

  const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chat,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  }).catch(() => null);

  if (!resp || !resp.ok) {
    return json({ ok: false, error: "telegram_failed" }, 502);
  }
  return json({ ok: true });
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function text(body, status) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

// Сущности собираем из кусков: в одном литерале они не выживают.
  const AMP = "&" + "amp;";
  const LT = "&" + "lt;";
  const GT = "&" + "gt;";
  const QUOT = "&" + "quot;";

  function escapeHtml(s) {
    return String(s).replace(/&/g, AMP).replace(/</g, LT)
      .replace(/>/g, GT).replace(/"/g, QUOT);
  }

export default {
  async fetch(request, env) {
    // Всё same-origin: CORS не нужен, preflight с чужих сайтов не одобряем.
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
    }

    // Заявки из разговора: /realtime-relay-leads. Сюда же можно будет
    // повесить хранение, но пока это труба в Telegram.
    const url = new URL(request.url);
    if (url.pathname === "/realtime-relay-leads") {
      return handleLead(request, env);
    }

    const upgrade = (request.headers.get("Upgrade") || "").toLowerCase();
    if (upgrade !== "websocket") {
      return text("Голосовой релей: ожидается WebSocket.\n", 400);
    }

    // Ключей пользуется только витрина: иначе любой пришедший на адрес
    // разговаривал бы за счёт триального баланса.
    const allowed = env.POLY_ALLOWED_ORIGIN || DEFAULT_ORIGIN;
    const origin = request.headers.get("Origin") || "";
    const allowList = allowed.split(",").map((s) => s.trim()).filter(Boolean);
    if (allowList.length && !allowList.includes(origin)) {
      return text("Origin не разрешён.\n", 403);
    }

    if (!env.POLY_API_KEY) {
      return text("Голосовой помощник временно недоступен.\n", 503);
    }

    // Лимит одновременных разговоров с одного IP: ограничивает расход на модель.
    // Счётчик занимаем только перед рукопожатием и обязательно освобождаем при
    // любой ошибке апстрима — иначе адрес навсегда упирался бы в лимит.
    const ip = request.headers.get("cf-connecting-ip") || "?";
    const active = activeSessions.get(ip) || 0;
    if (active >= MAX_SESSIONS_PER_IP) {
      return text("Слишком много одновременных разговоров.\n", 429);
    }
    activeSessions.set(ip, active + 1);
    if (activeSessions.size > 2000) activeSessions.clear();
    const release = () => {
      const left = (activeSessions.get(ip) || 1) - 1;
      if (left > 0) activeSessions.set(ip, left); else activeSessions.delete(ip);
    };

    // Workers не принимают схему wss:// в fetch: рукопожатие идёт через https://
    const upstreamUrl = (env.POLY_UPSTREAM || DEFAULT_UPSTREAM)
      .replace(/^wss:\/\//, "https://")
      .replace(/^ws:\/\//, "http://");
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Сначала рукопожатие с моделью, и только потом принимаем клиента: иначе
    // при отказе апстрима посетитель получает слепой обрыв вместо причины.
    let upstream;
    try {
      const resp = await fetch(upstreamUrl, {
        headers: {
          Upgrade: "websocket",
          "X-API-KEY": env.POLY_API_KEY,
          "User-Agent": USER_AGENT,
          Origin: allowed,
        },
      });
      upstream = resp.webSocket;
      if (!upstream) {
        // Тело ответа апстрима посетителю не отдаём (там могут быть детали
        // аккаунта) — только в лог Worker-а: `wrangler tail`.
        const body = await resp.text().catch(() => "");
        console.warn("upstream refused", resp.status, body.slice(0, 300));
        release();
        return text("Голосовой помощник временно недоступен.\n", 502);
      }
      upstream.accept();
    } catch (err) {
      console.warn("upstream unreachable", String(err).slice(0, 300));
      release();
      return text("Голосовой помощник временно недоступен.\n", 502);
    }

    server.accept({ allowHalfOpen: true });

    const timer = setTimeout(() => reject(server, 1001, "session limit"), MAX_SESSION_MS);

    // Двусторонняя труба: кадры идут как есть, ключ наружу не отдаётся.
    server.addEventListener("message", (event) => {
      try {
        upstream.send(event.data);
      } catch (_) {
        /* апстрим закрылся — закроем и клиента */
      }
    });

    upstream.addEventListener("message", (event) => {
      try {
        server.send(event.data);
      } catch (_) {
        /* клиент ушёл */
      }
    });

    let closed = false;
    const closeBoth = () => {
      clearTimeout(timer);
      if (!closed) {
        closed = true;
        release();
      }
      reject(server, 1000, "closed");
      reject(upstream, 1000, "closed");
    };
    server.addEventListener("close", closeBoth);
    upstream.addEventListener("close", closeBoth);
    server.addEventListener("error", closeBoth);
    upstream.addEventListener("error", closeBoth);

    return new Response(null, { status: 101, webSocket: client });
  },
};