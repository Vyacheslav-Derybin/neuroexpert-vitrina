/* ai-deryabin.ru: бесшовный чертёжный лист на WebGL.
   Один полноэкранный треугольник, вся сцена в фрагментном шейдере.
   Слой fixed на весь экран: сетка и шестерни привязаны к координатам документа
   (u_scroll), поэтому при прокрутке лист едет вместе с контентом, а не стоит.
   Всё движение периодично с периодом u_period: цикл бесшовный.
   DPR ограничен, кадры троттлятся до ~30 fps, reduced-motion = один кадр. */
(() => {
  "use strict";

  const canvas = document.getElementById("fin-gl");
  if (!canvas) return;

  const hero = document.querySelector(".fin-hero");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const DEBUG = /[?&]gl-debug\b/.test(window.location.search);
  let gl = null;
  try {
    gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: DEBUG });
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

const float PI = 3.14159265359;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float ringLine(float d, float r, float w) {
  return smoothstep(w, 0.0, abs(d - r));
}

// техническая шестерня: зубья, внутреннее кольцо, ступица, спицы
float gear(vec2 p, float R, float teeth, float toothH, float rot, float px) {
  float d = length(p);
  float a = atan(p.y, p.x) + rot;
  float k = cos(a * teeth);
  float prof = R + toothH * smoothstep(-0.5, 0.6, k);
  float rI = R * 0.68;

  // контур зуба двойной линией, как на чертеже
  float g = ringLine(d, prof, px);
  g += 0.55 * ringLine(d, prof - 3.4 * px, px * 0.7);
  g += 0.7 * ringLine(d, rI, px);
  g += 0.7 * ringLine(d, R * 0.28, px);
  g += 0.5 * ringLine(d, R * 0.12, px);

  // спицы
  float sa = abs(sin(mod(a, PI / 3.0)));
  float spoke = smoothstep(1.7 * px, 0.55 * px, sa * d) * step(R * 0.28, d) * step(d, rI);
  g += 0.55 * spoke;

  // осевые метки
  float cross = step(R * 0.06, d) * step(d, R * 0.16) * smoothstep(1.5 * px, 0.3 * px, min(abs(p.x), abs(p.y)));
  g += 0.4 * cross;

  // лёгкая заливка кольца
  float fill = smoothstep(prof, prof - 1.2, d) * smoothstep(rI, rI + 1.2, d);
  g += 0.05 * fill;

  return clamp(g, 0.0, 1.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 res = u_res;
  float mn = min(res.x, res.y);
  vec2 uv = frag / res;
  // координаты документа: при скролле лист едет под контентом
  vec2 doc = frag + vec2(0.0, u_scroll);
  float phase = u_time / u_period;

  // бумага, зерно, виньетка
  vec3 paper = vec3(0.937, 0.945, 0.957);
  paper += (hash21(frag * 0.85) - 0.5) * 0.014;
  float vig = smoothstep(1.1, 0.3, length(uv - 0.5));
  paper *= mix(0.988, 1.0, vig);

  // чертёжная сетка: 24 px мелкая, 120 px основная
  vec2 gd = abs(fract(doc / 24.0) - 0.5) * 24.0;
  float minor = 1.0 - smoothstep(0.0, 1.0, min(gd.x, gd.y));
  vec2 gd2 = abs(fract(doc / 120.0) - 0.5) * 120.0;
  float major = 1.0 - smoothstep(0.0, 1.0, min(gd2.x, gd2.y));
  vec3 lineInk = vec3(0.25, 0.33, 0.48);
  paper = mix(paper, lineInk, minor * 0.045 + major * 0.075);

  // шестерни по всему листу: решётка в координатах документа
  float turn = 2.0 * PI * phase;
  float px = 1.5 / mn;
  vec3 steel = vec3(0.42, 0.45, 0.50);

  float cellH = 760.0;
  float row = floor(doc.y / cellH);
  float gears = 0.0;
  for (int j = 0; j <= 1; j++) {
    float ci = row + float(j);
    float h = hash21(vec2(ci, 7.31));
    float h2 = hash21(vec2(ci, 3.7));
    vec2 center = vec2(res.x * (0.06 + 0.88 * h2), (ci + 0.5) * cellH + (hash21(vec2(ci, 9.1)) - 0.5) * 260.0);
    float R = 0.15 + 0.17 * h;
    float teeth = 10.0 + floor(h * 10.0);
    float dir = h2 > 0.5 ? 1.0 : -1.0;
    gears += gear((doc - center) / mn, R, teeth, R * 0.12, turn * dir + h * 6.28, px);
  }
  paper = mix(paper, steel, clamp(gears, 0.0, 1.0) * 0.42);

  // пылинки в координатах документа: уезжают вместе с листом
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    vec2 base = vec2(hash21(vec2(fi, 1.7)) * res.x, hash21(vec2(fi, 9.2)) * res.y * 1.4);
    float ph = hash21(vec2(fi, 4.1)) * 2.0 * PI;
    vec2 pos = base + 14.0 * vec2(sin(2.0 * PI * phase + ph), cos(2.0 * PI * phase + ph * 1.7));
    float dotA = smoothstep(1.7, 0.0, length((doc - pos)));
    paper = mix(paper, vec3(0.55, 0.58, 0.63), dotA * 0.3);
  }

  // медленный блик по экрану, гаснет на краях цикла
  float sx = mix(-0.35, 1.35, phase);
  float band = exp(-pow((uv.x - sx + (uv.y - 0.5) * 0.22) / 0.20, 2.0));
  paper += vec3(band * sin(PI * phase) * 0.14);

  gl_FragColor = vec4(paper, 1.0);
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

  const PERIOD = 60;
  const DPR_CAP = 1.5;
  const FRAME_MS = 1000 / 30;
  const t0 = performance.now();
  let raf = 0;
  let last = 0;
  let scrollY = 0;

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
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, ((now - t0) / 1000) % PERIOD);
    gl.uniform1f(uPeriod, PERIOD);
    gl.uniform1f(uScroll, scrollY * Math.min(window.devicePixelRatio || 1, DPR_CAP));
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

  const onScroll = () => {
    scrollY = window.scrollY || 0;
    if (reduce) paint(performance.now());
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    if (reduce) paint(performance.now());
  }, { passive: true });
  scrollY = window.scrollY || 0;

  if (reduce) {
    paint(performance.now());
  } else {
    start();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
  }
})();
