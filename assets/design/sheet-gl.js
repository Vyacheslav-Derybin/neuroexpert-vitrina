/* ai-deryabin.ru: бесшовный чертёжный лист на WebGL.
   Один полноэкранный треугольник, вся сцена в фрагментном шейдере.
   Слой fixed на весь экран: сетка, реперы и кинематические пары шестерён
   привязаны к координатам документа (u_scroll), поэтому при прокрутке
   лист едет вместе с контентом. Курсор (u_mouse) подсвечивает кальку
   и проявляет тонкую суб-миллиметровку.
   Всё движение периодично с периодом u_period: цикл бесшовный.
   DPR ограничен, кадры троттлятся до ~30 fps, reduced-motion = статичный лист. */
(() => {
  "use strict";

  const canvas = document.getElementById("fin-gl");
  if (!canvas) return;

  const conn = navigator.connection || {};
  const lowPower = !!conn.saveData
    || (navigator.deviceMemory && navigator.deviceMemory <= 2)
    || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || lowPower;

  const DEBUG = /[?&]gl-debug\b/.test(window.location.search);
  let gl = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: DEBUG
    });
    if (!gl) gl = canvas.getContext("experimental-webgl");
  } catch (_) {
    gl = null;
  }
  if (!gl) return;

  const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_time;
uniform float u_period;
uniform float u_scroll;
uniform vec2 u_mouse;

const float PI = 3.14159265359;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float ringLine(float d, float r, float w) {
  return smoothstep(w, 0.0, abs(d - r));
}

// Инженерная шестерня: эвольвентный профиль зуба, делительная окружность,
// нониусные засечки, облегчённые сектора, ступица со шпоночным пазом.
float gear(vec2 p, float R, float teeth, float toothH, float rot, float px) {
  float d = length(p);
  if (d > R + toothH + 6.0 * px) return 0.0;

  float a = atan(p.y, p.x) + rot;
  float k = cos(a * teeth);
  float prof = R + toothH * smoothstep(-0.45, 0.55, k);
  float rPitch = R + toothH * 0.15;
  float rI = R * 0.70;
  float rHub = R * 0.28;
  float rBore = R * 0.12;

  // Внешний контур зуба двойной чертёжной линией
  float g = ringLine(d, prof, px * 1.05);
  g += 0.55 * ringLine(d, prof - 3.2 * px, px * 0.7);

  // Делительная окружность (штрих-пунктир)
  float dash = smoothstep(-0.2, 0.2, sin(a * teeth * 1.5));
  g += 0.42 * ringLine(d, rPitch, px * 0.75) * dash;

  // Внутренний обод, ступица и посадочное отверстие
  g += 0.78 * ringLine(d, rI, px);
  g += 0.50 * ringLine(d, rI - 2.6 * px, px * 0.65);
  g += 0.75 * ringLine(d, rHub, px);
  g += 0.60 * ringLine(d, rBore, px);

  // Нониусные шкалы по внутреннему ободу
  float tickA = abs(sin(a * teeth * 0.5));
  float ticks = smoothstep(1.4 * px, 0.3 * px, tickA * d) * step(rI - 7.0 * px, d) * step(d, rI);
  g += 0.45 * ticks;

  // 6 силовых спиц с двойной кромкой
  float sa = abs(sin(mod(a, PI / 3.0)));
  float spoke = smoothstep(2.1 * px, 0.7 * px, sa * d) * step(rHub, d) * step(d, rI);
  float spokeEdge = ringLine(sa * d, 2.4 * px, px * 0.65) * step(rHub, d) * step(d, rI);
  g += 0.52 * spoke + 0.35 * spokeEdge;

  // Осевое перекрестие в центре
  float cross = step(R * 0.04, d) * step(d, R * 0.20) * smoothstep(1.3 * px, 0.25 * px, min(abs(p.x), abs(p.y)));
  g += 0.48 * cross;

  // Лёгкая техническая тонировка тела шестерни
  float fill = smoothstep(prof, prof - 1.5 * px, d) * smoothstep(rI, rI + 1.5 * px, d);
  float hubFill = smoothstep(rHub, rHub - 1.2 * px, d) * smoothstep(rBore, rBore + 1.2 * px, d);
  g += 0.065 * fill + 0.055 * hubFill;

  return clamp(g, 0.0, 1.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 res = u_res;
  float mn = min(res.x, res.y);
  vec2 uv = frag / res;

  // Координаты документа: при прокрутке чертёжный лист движется вместе со страницей
  vec2 doc = vec2(frag.x, res.y - frag.y + u_scroll);
  float phase = u_time / u_period;
  float turn = 2.0 * PI * phase;

  // Расстояние до курсора (в экранных координатах)
  vec2 mouseFrag = vec2(u_mouse.x, res.y - u_mouse.y);
  float mouseDist = length(frag - mouseFrag);
  float mouseSpot = exp(-pow(mouseDist / (mn * 0.34), 2.0));

  // Инженерная бумага с благородным зерном и мягким светом
  vec3 paper = vec3(0.941, 0.949, 0.962);
  paper += (hash21(frag * 0.85) - 0.5) * 0.011;
  float vig = smoothstep(1.18, 0.24, length(uv - 0.5));
  paper *= mix(0.984, 1.003, vig);

  // Трёхуровневая миллиметровая сетка:
  // 8px суб-миллиметровка (проявляется под курсором), 24px рабочая, 120px модульная
  vec2 gdSub = abs(fract(doc / 8.0) - 0.5) * 8.0;
  float subGrid = (1.0 - smoothstep(0.0, 0.85, min(gdSub.x, gdSub.y))) * mouseSpot;

  vec2 gdMin = abs(fract(doc / 24.0) - 0.5) * 24.0;
  float minor = 1.0 - smoothstep(0.0, 0.95, min(gdMin.x, gdMin.y));

  vec2 gdMaj = abs(fract(doc / 120.0) - 0.5) * 120.0;
  float major = 1.0 - smoothstep(0.0, 1.05, min(gdMaj.x, gdMaj.y));

  // Реперные крестики (+) на узлах модульной сетки 120px
  vec2 nodeDist = abs(fract(doc / 120.0 + 0.5) - 0.5) * 120.0;
  float fiducial = (1.0 - smoothstep(0.0, 1.1, min(nodeDist.x, nodeDist.y)))
                 * step(max(nodeDist.x, nodeDist.y), 4.5);

  vec3 lineInk = vec3(0.22, 0.31, 0.47);
  vec3 neonCyan = vec3(0.18, 0.64, 0.78);
  vec3 deepBlue = vec3(0.23, 0.34, 0.80);

  float gridWeight = minor * (0.046 + 0.032 * mouseSpot)
                   + major * (0.082 + 0.055 * mouseSpot)
                   + subGrid * 0.035;
  paper = mix(paper, mix(lineInk, neonCyan, mouseSpot * 0.45), gridWeight);
  paper = mix(paper, mix(lineInk, deepBlue, 0.4 + 0.4 * mouseSpot), fiducial * (0.22 + 0.25 * mouseSpot));

  // Бегущий сканирующий импульс по горизонталям и вертикалям модульной сетки
  float scanWaveX = exp(-pow(fract(doc.x / 720.0 - phase * 2.0) * 6.0 - 3.0, 2.0));
  float scanWaveY = exp(-pow(fract(doc.y / 720.0 + phase * 1.0) * 6.0 - 3.0, 2.0));
  float gridPulse = major * (scanWaveX + scanWaveY) * 0.14;
  paper = mix(paper, neonCyan, clamp(gridPulse, 0.0, 0.25));

  // Кинематические узлы: ведущая шестерня + сцепленный сателлит + размерная ось
  float px = 1.45 / mn;
  float cellH = 660.0;
  float row = floor(doc.y / cellH);
  float gearsMain = 0.0;
  float gearsAccent = 0.0;

  for (int j = -1; j <= 1; j++) {
    float ci = row + float(j);
    float h = hash21(vec2(ci, 7.31));
    float h2 = hash21(vec2(ci, 3.7));
    float side = mod(ci, 2.0) < 0.5 ? 0.11 + 0.14 * h2 : 0.89 - 0.14 * h2;
    vec2 center = vec2(
      res.x * side,
      (ci + 0.5) * cellH + (hash21(vec2(ci, 9.1)) - 0.5) * 180.0
    );

    float R1 = 0.14 + 0.13 * h;
    float teeth1 = 12.0 + floor(h * 8.0) * 2.0;
    float toothH1 = R1 * 0.105;
    float dir = mod(ci, 2.0) < 0.5 ? 1.0 : -1.0;
    vec2 p1 = (doc - center) / mn;

    gearsMain += gear(p1, R1, teeth1, toothH1, turn * dir + h * 6.28, px);

    // Сцепленная малая шестерня-сателлит (передаточное число 2:1)
    float R2 = R1 * 0.52;
    float teeth2 = teeth1 * 0.5;
    float toothH2 = toothH1 * 0.85;
    float orbitAng = (h2 - 0.5) * 1.4 + (mod(ci, 2.0) < 0.5 ? 0.55 : 2.59);
    float dist12 = R1 + R2 + toothH1 * 0.55;
    vec2 p2 = p1 - vec2(cos(orbitAng), sin(orbitAng)) * dist12;
    gearsAccent += gear(p2, R2, teeth2, toothH2, -turn * dir * 2.0 + PI / teeth2, px);

    // Тонкая выносная окружность вокруг узла и ГОСТовские размерные оси
    float dNode = length(p1);
    gearsAccent += 0.30 * ringLine(dNode, R1 * 1.24, px * 0.7) * step(0.2, sin(atan(p1.y, p1.x) * 6.0));
    float axisLine = smoothstep(1.1 * px, 0.2 * px, min(abs(p1.x), abs(p1.y)))
                   * step(R1 * 0.92, dNode) * step(dNode, R1 * 1.38);
    gearsAccent += 0.34 * axisLine;
    // Линия межосевого расстояния между ведущей и сателлитом
    vec2 dir12 = vec2(cos(orbitAng), sin(orbitAng));
    float proj = dot(p1, dir12);
    float perp = abs(p1.x * (-dir12.y) + p1.y * dir12.x);
    float centerLine = smoothstep(0.9 * px, 0.15 * px, perp) * step(0.0, proj) * step(proj, dist12);
    gearsAccent += 0.32 * centerLine * step(0.0, sin(proj / (px * 6.0)));
  }

  vec3 steel = vec3(0.36, 0.42, 0.51);
  vec3 steelGlow = mix(steel, neonCyan, 0.46 * mouseSpot);
  paper = mix(paper, steelGlow, clamp(gearsMain, 0.0, 1.0) * (0.40 + 0.18 * mouseSpot));
  paper = mix(paper, mix(steel, deepBlue, 0.30), clamp(gearsAccent, 0.0, 1.0) * (0.30 + 0.16 * mouseSpot));

  // Инженерные микро-частицы в координатах листа
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    vec2 base = vec2(
      hash21(vec2(fi, 1.7)) * res.x,
      mod(hash21(vec2(fi, 9.2)) * 2400.0, res.y * 2.2)
    );
    float ph = hash21(vec2(fi, 4.1)) * 2.0 * PI;
    vec2 pos = base + 16.0 * vec2(sin(turn + ph), cos(turn + ph * 1.5));
    vec2 dPos = vec2(doc.x - pos.x, mod(doc.y - pos.y, res.y * 1.8));
    float dotA = smoothstep(2.2, 0.0, length(dPos));
    paper = mix(paper, mix(vec3(0.45, 0.52, 0.62), neonCyan, 0.5), dotA * 0.34);
  }

  // Мягкое локальное просветление кальки под курсором
  paper += vec3(0.012, 0.022, 0.028) * mouseSpot;

  // Медленный диагональный световой блик по листу
  float sx = mix(-0.35, 1.35, phase);
  float band = exp(-pow((uv.x - sx + (uv.y - 0.5) * 0.22) / 0.19, 2.0));
  paper += vec3(band * sin(PI * phase) * 0.11);

  gl_FragColor = vec4(clamp(paper, 0.0, 1.0), 1.0);
}
`;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("fin-gl shader:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "u_res");
  const uTime = gl.getUniformLocation(prog, "u_time");
  const uPeriod = gl.getUniformLocation(prog, "u_period");
  const uScroll = gl.getUniformLocation(prog, "u_scroll");
  const uMouse = gl.getUniformLocation(prog, "u_mouse");

  const PERIOD = 60;
  const DPR_CAP = 1.5;
  const FRAME_MS = 1000 / 30;
  const t0 = performance.now();
  let raf = 0;
  let last = 0;
  let scrollY = window.scrollY || 0;
  let mouseX = -9999;
  let mouseY = -9999;
  let targetMouseX = -9999;
  let targetMouseY = -9999;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const paint = (now) => {
    resize();
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    if (targetMouseX > -9000) {
      if (mouseX < -9000) {
        mouseX = targetMouseX;
        mouseY = targetMouseY;
      } else {
        mouseX += (targetMouseX - mouseX) * 0.18;
        mouseY += (targetMouseY - mouseY) * 0.18;
      }
    }
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduce ? 12.5 : ((now - t0) / 1000) % PERIOD);
    gl.uniform1f(uPeriod, PERIOD);
    gl.uniform1f(uScroll, scrollY * dpr);
    gl.uniform2f(uMouse, mouseX * dpr, mouseY * dpr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < FRAME_MS) return;
    last = now;
    paint(now);
  };

  const start = () => {
    if (raf) return;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  document.documentElement.classList.add("fin-gl-on");

  let pending = 0;
  const paintOnce = () => {
    if (raf || pending) return;
    pending = requestAnimationFrame((now) => {
      pending = 0;
      paint(now);
    });
  };

  const sync = () => {
    if (!reduce && !document.hidden) start();
    else { stop(); paintOnce(); }
  };

  window.addEventListener("scroll", () => {
    scrollY = window.scrollY || 0;
    paintOnce();
  }, { passive: true });

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    targetMouseX = e.clientX;
    targetMouseY = e.clientY;
    paintOnce();
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    targetMouseX = -9999;
    targetMouseY = -9999;
    mouseX = -9999;
    mouseY = -9999;
    paintOnce();
  }, { passive: true });

  window.addEventListener("resize", paintOnce, { passive: true });

  paint(performance.now());
  if (!reduce) {
    document.addEventListener("visibilitychange", sync);
    sync();
  }
})();
