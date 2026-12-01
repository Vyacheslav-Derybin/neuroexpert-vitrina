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

function reject(webSocket, code, reason) {
  try {
    webSocket.close(code, reason);
  } catch (_) {
    /* соединение уже могло закрыться */
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }

    const upgrade = (request.headers.get("Upgrade") || "").toLowerCase();
    if (upgrade !== "websocket") {
      return new Response(
        "Голосовой релей: ожидается WebSocket.\n",
        { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } },
      );
    }

    // Ключей пользуется только витрина: иначе любой пришедший на адрес
    // разговаривал бы за счёт триального баланса.
    const allowed = env.POLY_ALLOWED_ORIGIN || DEFAULT_ORIGIN;
    const origin = request.headers.get("Origin") || "";
    const allowList = allowed.split(",").map((s) => s.trim()).filter(Boolean);
    if (allowList.length && !allowList.includes(origin)) {
      return new Response("Origin не разрешён.\n", {
        status: 403,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    if (!env.POLY_API_KEY) {
      return new Response("Релей не настроен: нет POLY_API_KEY.\n", {
        status: 500,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    // Workers не принимают схему wss:// в fetch: рукопожатие идёт через https://
    const upstreamUrl = (env.POLY_UPSTREAM || DEFAULT_UPSTREAM)
      .replace(/^wss:\/\//, "https://")
      .replace(/^ws:\/\//, "http://");
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept({ allowHalfOpen: true });

    let upstream;
    let upstreamError = "";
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
        // Ответ без WebSocket: покажем статус и тело, иначе диагностики нет
        const body = await resp.text().catch(() => "");
        upstreamError = "upstream " + resp.status + " " + body.slice(0, 200);
        reject(server, 4401, upstreamError);
        // Ответ с WebSocket обязан быть 101 — поэтому здесь обычный текст
        return new Response(upstreamError, {
          status: 502,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }
      upstream.accept();
    } catch (err) {
      upstreamError = "upstream unreachable: " + String(err).slice(0, 200);
      reject(server, 4401, upstreamError);
      return new Response(upstreamError, {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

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

    const closeBoth = () => {
      clearTimeout(timer);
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