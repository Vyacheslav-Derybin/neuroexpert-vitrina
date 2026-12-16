/**
 * Голосовой агент витрины — браузерная часть.
 *
 * Поток: микрофон → PCM16 → WebSocket (свой релей, без ключа) → модель,
 *        ответ модели → PCM16 24 кГц → Web Audio → анализатор → аватар.
 *
 * Протокол: OpenAI Realtime (GA) + расширения PolyAI (poly_*).
 * Аудио входа объявляется реальной частотой AudioContext, сервер ресемплит.
 */

const AGENT_SAMPLE_RATE_OUT = 24000;
const MAX_TURN_S = 300;

export class VoiceAgent {
  /**
   * @param {object} opts
   * @param {string} opts.relayUrl      wss-адрес релея, по умолчанию same-origin /realtime-relay
   * @param {object} opts.scenario      из scenario.js
   * @param {(state: string, data?: any) => void} opts.onState
   * @param {(line: {who: 'agent'|'user', text: string, final: boolean}) => void} opts.onLine
   * @param {(level: number) => void} opts.onLevel  0..1 громкость речи
   * @param {(err: {code: string, message: string}) => void} opts.onError
   */
  constructor(opts) {
    this.relayUrl =
      opts.relayUrl ||
      (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/realtime-relay";
    this.scenario = opts.scenario;
    this.onState = opts.onState || (() => {});
    this.onLine = opts.onLine || (() => {});
    this.onLevel = opts.onLevel || (() => {});
    this.onError = opts.onError || (() => {});

    this.ws = null;
    this.ctx = null;
    this.stream = null;
    this.worklet = null;
    this.fallbackNode = null;
    this.source = null;
    this.analyser = null;
    this.gain = null;
    this.nextTime = 0;
    this.playing = 0;
    this.micRms = 0;
    this.state = "idle";
    this.startedAt = 0;
    this.maxSessionMs = 5 * 60 * 1000; // страховка для триального лимита сессий
  }

  /** Тишина и речь сбрасывают сторож: разговор живой, пока идёт диалог. */
  _noteActivity() {
    if (this._activityBump) this._activityBump();
  }

  setState(state, data) {
    if (this.state !== state) {
      this.state = state;
      this.onState(state, data);
    } else if (data !== undefined) {
      this.onState(state, data);
    }
  }

  async start(sharedContext) {
    if (this.state === "connecting" || this.state === "live") return;
    this.setState("connecting");

    // AudioContext создаём здесь, внутри цепочки клика: на iOS жест
    // теряется после await, и браузер оставляет контекст в suspended.
    this.ctx = sharedContext
      || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    if (this.ctx.state === "suspended") await this.ctx.resume();

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      this.setState("idle");
      this.onError({ code: "mic-denied", message: "Нет доступа к микрофону" });
      return;
    }

    // Выход модели: 24 кГц PCM16. Анализатор держит уровень для аватара.
    this.gain = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.75;
    this.gain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.nextTime = this.ctx.currentTime;
    this._tickLevel();

    this._openSocket();
    this._startMic();
    this.startedAt = Date.now();
    this._startWatchdog();
    this.setState("live");
  }

  /** Страховка для триала: пустой разговор не должен занимать слот. */
  _startWatchdog() {
    let lastActivity = Date.now();
    const bump = () => { lastActivity = Date.now(); };
    this._activityBump = bump;

    this._watchdog = setInterval(() => {
      if (this.state === "idle") return;
      const silentFor = Date.now() - lastActivity;
      const tooLong = Date.now() - this.startedAt > this.maxSessionMs;
      if (silentFor > 90000 || tooLong) {
        this._autoStopped = true;
        this.onError({
          code: tooLong ? "session-long" : "session-idle",
          message: tooLong
            ? "Разговор шёл дольше лимита — чтобы освободить место другим, остановил его. Нажмите «Говорить» снова."
            : "Микрофон молчит больше полутора минут — остановил разговор. Нажмите «Говорить», когда будете готовы.",
        });
        this.stop();
      }
    }, 10000);
  }

  _openSocket() {
    this.ws = new WebSocket(this.relayUrl);
    this.ws.binaryType = "arraybuffer";

    this.ws.onopen = () => {
      const rate = this.ctx ? this.ctx.sampleRate : 48000;
      this._sendSession(rate);
    };

    this.ws.onmessage = (event) => this._onMessage(event);

    this.ws.onclose = (event) => {
      // Пробный тариф пускает только два разговора одновременно, поэтому
      // отказ — обычное дело. Голый код 1006 посетителю ничего не объяснит.
      const FRIENDLY = {
        1006: "Сервис не ответил вовремя — нажмите «Говорить» ещё раз",
        4290: "Сейчас идут два разговора — на пробном тарифе это предел. Попробуйте через минуту",
        4401: "Доступ к сервису отклонён",
        4410: "Разговор вышел по времени — начните заново",
        4408: "Разговор прерван: слишком долго тишина",
        1001: "Разговор завершён",
      };
      const friendly = FRIENDLY[event.code] || event.reason || "соединение закрыто";
      if (this.state !== "idle") {
        this.setState("idle");
        if (event.code !== 1000) {
          this.onError({ code: "relay-" + event.code, message: friendly });
        }
      }
      this._teardownAudio();
    };

    this.ws.onerror = () => {
      if (this.state === "connecting") {
        this.onError({ code: "relay-unreachable", message: "Релей не отвечает" });
      }
    };
  }

  _sendSession(rate) {
    const s = this.scenario;
    const session = {
      instructions: s.instructions,
      output_modalities: ["audio"], // API говорит ответ вслух, текст приходит транскриптом
      audio: {
        input: {
          format: { type: "audio/pcm", rate },
          turn_detection: { type: "server_vad", create_response: true },
        },
      },
      poly_response_language: s.language || "ru",
      poly_first_assistant_message: s.greeting,
    };
    if (this.tools && this.tools.length) session.tools = this.tools;
    // В session.audio.output уходит ТОЛЬКО voice: недокументированные ключи
    // (speed/emotion) реалтайм-API может отвергнуть и сессия не начнётся.
    const voice = this._voiceOverride || s.voice;
    if (voice) session.audio = { ...session.audio, output: { voice } };
    if (s.knowledge && s.knowledge.length) session.poly_knowledge = s.knowledge;

    this._send({ type: "session.update", session });
  }

  /** Смена голоса на живую сессию: собеседник не прерывается. */
  setVoice(id) {
    this._voiceOverride = id || null;
    if (this.state === "live") this._sendSession(this.ctx ? this.ctx.sampleRate : 48000);
  }

  async _startMic() {
    this.source = this.ctx.createMediaStreamSource(this.stream);

    const workletUrl = new URL("pcm-worklet.js", import.meta.url);
    try {
      await this.ctx.audioWorklet.addModule(workletUrl.href);
      this.worklet = new AudioWorkletNode(this.ctx, "pcm-worklet");
      this.worklet.port.onmessage = (event) => {
        const { pcm, rms } = event.data;
        this.micRms = rms;
        this._send({ type: "input_audio_buffer.append", audio: toBase64(pcm) });
      };
      this.source.connect(this.worklet);
      // worklet на выход не подключаем: он только считает и шлёт кадры
    } catch (err) {
      // Старые браузеры без AudioWorklet: ScriptProcessor тянет ту же лямбду.
      const node = this.ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (e) => {
        const channel = e.inputBuffer.getChannelData(0);
        const pcm = new Int16Array(channel.length);
        let sum = 0;
        for (let i = 0; i < channel.length; i++) {
          const s = channel[i];
          sum += s * s;
          pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        this.micRms = Math.sqrt(sum / channel.length);
        this._send({ type: "input_audio_buffer.append", audio: toBase64(pcm.buffer) });
      };
      this.source.connect(node);
      node.connect(this.ctx.destination);
      this.fallbackNode = node;
    }
  }

  _onMessage(event) {
    let ev;
    try {
      ev = JSON.parse(typeof event.data === "string" ? event.data : "{}");
    } catch (_) {
      return;
    }
    const type = ev.type || "";

    if (type === "session.created") {
      this.setState("live", { session: ev.session });
      return;
    }

    if (type === "response.created") {
      // Граница хода: сервер может присылать .done предыдущего ответа
      // уже после начала следующего, поэтому делим по началу ответа.
      this.onLine({ who: "agent", boundary: true });
      return;
    }

    if (type.endsWith("input_audio_transcription.delta")) {
      this.onLine({ who: "user", text: ev.delta || "", final: false });
      return;
    }
    if (type.endsWith("input_audio_transcription.completed")) {
      this.onLine({ who: "user", text: ev.transcript || "", final: true });
      return;
    }

    if (type.endsWith("output_audio_transcript.delta")) {
      this.onLine({ who: "agent", text: ev.delta || "", final: false });
      return;
    }
    if (type.endsWith("output_audio_transcript.done")) {
      this.onLine({ who: "agent", text: ev.transcript || "", final: true });
      return;
    }

    if (type === "response.output_audio.delta") {
      this._enqueueAudio(ev.delta);
      return;
    }
    if (type === "response.output_audio.done") {
      return;
    }

    if (type === "input_audio_buffer.speech_started") {
      // Перебивание: свой же голос глушит воспроизведение ответа.
      this._stopPlayback();
      this.onLine({ who: "user", text: "", final: false, clear: true });
      this._noteActivity();
      return;
    }

    if (type === "response.function_call_arguments.done") {
      // Модель позвала инструмент: отдаём наружу, ждём результат.
      this._noteActivity();
      if (this.onToolCall) {
        this.onToolCall({
          name: ev.name || "",
          arguments: ev.arguments || "{}",
          callId: ev.call_id || "",
        });
      }
      return;
    }

    if (type === "error") {
      const message = (ev.error && (ev.error.message || ev.error.code)) || "ошибка сессии";
      this.onError({ code: (ev.error && ev.error.code) || "session-error", message });
      return;
    }
  }

  _send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  _enqueueAudio(base64) {
    if (!this.ctx || !base64) return;
    const bytes = base64ToBytes(base64);
    if (bytes.byteLength < 2) return;
    const samples = bytes.byteLength - (bytes.byteLength % 2);
    const pcm = new Int16Array(bytes.buffer, bytes.byteOffset, samples / 2);
    const buffer = this.ctx.createBuffer(1, pcm.length, AGENT_SAMPLE_RATE_OUT);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) {
      channel[i] = pcm[i] < 0 ? pcm[i] / 0x8000 : pcm[i] / 0x7fff;
    }
    const node = this.ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(this.gain);
    const now = this.ctx.currentTime;
    this.nextTime = Math.max(this.nextTime, now + 0.02);
    node.start(this.nextTime);
    this.nextTime += buffer.duration;
    this.playing += 1;
    node.onended = () => {
      this.playing -= 1;
    };
  }

  _stopPlayback() {
    if (!this.ctx) return;
    this.nextTime = this.ctx.currentTime;
    this.playing = 0;
  }

  _tickLevel() {
    if (!this.analyser) return;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    const step = () => {
      if (!this.analyser) return;
      this.analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const outRms = Math.sqrt(sum / data.length);
      const level = Math.min(1, Math.max(outRms * 2.6, this.micRms * 0.5));
      this.onLevel(level);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /** Ответ инструменту: без него модель не продолжит разговор. */
  sendToolResult(callId, output) {
    this._send({
      type: "conversation.item.create",
      item: { type: "function_call_output", call_id: callId, output },
    });
    this._send({ type: "response.create" });
    this._noteActivity();
  }

  mute(on) {
    if (this.gain) this.gain.gain.value = on ? 0 : 1;
    if (this.worklet) this.worklet.port.postMessage({ mute: on });
    if (this.stream) {
      this.stream.getAudioTracks().forEach((t) => (t.enabled = !on));
    }
  }

  stop() {
    if (this._watchdog) {
      clearInterval(this._watchdog);
      this._watchdog = null;
    }
    this._teardownAudio();
    try {
      this.ws && this.ws.readyState === WebSocket.OPEN && this.ws.close(1000, "user ended");
    } catch (_) {}
    this.ws = null;
    this.setState("idle");
  }

  _teardownAudio() {
    try {
      this.worklet && this.worklet.disconnect();
      this.fallbackNode && this.fallbackNode.disconnect();
      this.source && this.source.disconnect();
      this.gain && this.gain.disconnect();
      this.analyser && this.analyser.disconnect();
      this.stream && this.stream.getTracks().forEach((t) => t.stop());
      this.ctx && this.ctx.close();
    } catch (_) {}
    this.worklet = null;
    this.fallbackNode = null;
    this.source = null;
    this.gain = null;
    this.analyser = null;
    this.ctx = null;
    this.stream = null;
    this.nextTime = 0;
    this.playing = 0;
    this.micRms = 0;
  }
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}