# Рендер кадров «частицы собираются в чертёж» — 4 набора:
# {dark,light} x {desktop 1600x900, mobile 900x1350}.
# Прозрачный WebP (альфа) — поверх CSS-градиента героя.
# Математика повторяет live.js: scatter -> target, stagger+smoothstep, дрожание.
import math, random, os
from PIL import Image, ImageDraw

OUT = r"C:\SuperAgent\vitrine\assets\anim"
N = 72                      # кадров на набор
SEED = 42

# ---- геометрия чертежа (viewBox 400x300, как .bp в index.html) ----
def seg(x1,y1,x2,y2): return ((x1,y1),(x2,y2))
SEGS = [
    seg(60,220,60,120), seg(60,120,160,60), seg(160,60,260,120), seg(260,120,260,220),
    seg(100,220,100,150), seg(100,150,160,118), seg(160,118,220,150), seg(220,150,220,220),
    seg(40,220,280,220), seg(36,234,284,234),
]
for i in range(15):
    x = 46 + i*16
    SEGS.append(seg(x,236,x+8,246))
for x in (40,280):
    d = 1 if x==40 else -1
    SEGS += [seg(x,227,x,213), seg(x,213,x+6*d,213), seg(x,213,x,207)]
SEGS += [seg(40,260,280,260), seg(300,60,300,220), seg(296,60,304,60), seg(296,220,304,220)]
SEGS += [seg(300,140,306,140), seg(303,136,306,140), seg(306,140,303,144)]
CIRCLES = [(160,60,5.0)]
DOTS = [(160,60),(100,220),(220,220)]

def sample_targets(step=2.2):
    pts = []
    for (x1,y1),(x2,y2) in SEGS:
        L = math.hypot(x2-x1, y2-y1)
        n = max(2, int(L/step))
        for k in range(n+1):
            t = k/n
            pts.append((x1+(x2-x1)*t, y1+(y2-y1)*t))
    for cx,cy,r in CIRCLES:
        n = max(8, int(2*math.pi*r/step))
        for k in range(n):
            a = 2*math.pi*k/n
            pts.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    for cx,cy in DOTS:
        pts.append((cx,cy))
    return pts

TARGETS = sample_targets()

# ---- палитры ----
DARK_DOTS = [(224,244,255,0.9),(224,244,255,0.9),(224,244,255,0.9),
             (0,212,255,0.9),(0,212,255,0.8),(255,0,128,0.85),(122,92,255,0.85)]
LIGHT_DOTS = [(21,21,16,0.62),(21,21,16,0.62),(21,21,16,0.62),
              (217,72,28,0.6),(217,72,28,0.55),(31,77,59,0.55)]

def smooth(x): return x*x*(3-2*x)

def render(theme, W, H, tag):
    rnd = random.Random(SEED + (0 if theme=="dark" else 1) + (0 if W>1000 else 7))
    dots = DARK_DOTS if theme=="dark" else LIGHT_DOTS
    n = 1500 if W > 1000 else 850
    # rect чертежа в кадре
    if W > 1000:
        w = 0.52*W; h = w*0.75
        x = W - w - 0.04*W; y = (H - h)/2
    else:
        w = 0.84*W; h = w*0.75
        x = (W - w)/2; y = H*0.30
    sx = w/400.0; sy = h/300.0

    parts = []
    for i in range(n):
        tg = TARGETS[rnd.randrange(len(TARGETS))]
        parts.append({
            "sx": rnd.uniform(0.02, 0.98), "sy": rnd.uniform(0.12, 0.97),
            "tx": x + tg[0]*sx, "ty": y + tg[1]*sy,
            "delay": rnd.uniform(0, 0.55),
            "jx": rnd.uniform(0, 6.28), "jy": rnd.uniform(0, 6.28),
            "ja": rnd.uniform(1.2, 4.0), "js": rnd.uniform(0.8, 2.4),
            "sz": rnd.uniform(1.6, 3.4) * (1.6 if W>1000 else 1.0),
            "c": dots[rnd.randrange(len(dots))],
            "glow": rnd.random() < (0.09 if theme=="dark" else 0.0),
            "ph": rnd.uniform(0, 6.28),
        })

    d = os.path.join(OUT, theme, "d" if W > 1000 else "m")
    os.makedirs(d, exist_ok=True)
    for f in range(N):
        prog = f/(N-1)
        t = f * 0.22   # «время» для дрожания/мерцания
        img = Image.new("RGBA", (W, H), (0,0,0,0))
        dr = ImageDraw.Draw(img)
        for p in parts:
            lp = smooth(max(0.0, min(1.0, (prog - p["delay"])/(1 - p["delay"]))))
            bx, by = p["sx"]*W, p["sy"]*H
            px = bx + (p["tx"]-bx)*lp
            py = by + (p["ty"]-by)*lp
            amp = p["ja"]*(1.6-lp)
            px += math.sin(t*p["js"]*0.5 + p["jx"])*amp
            py += math.cos(t*p["js"]*0.45 + p["jy"])*amp
            tw = 0.6 + 0.4*math.sin(t*1.3 + p["ph"])
            a = p["c"][3]*tw*(0.28 + 0.72*min(1.0, prog*1.5))
            if a <= 0.03: continue
            col = p["c"][:3] + (int(a*255),)
            if p["glow"]:
                gr = p["sz"]*4.5
                gc = col[:3] + (int(a*0.22*255),)
                dr.ellipse([px-gr, py-gr, px+gr, py+gr], fill=gc)
            s = p["sz"]
            dr.rectangle([px-s/2, py-s/2, px+s/2, py+s/2], fill=col)
        img.save(os.path.join(d, "f%02d.webp" % f), "WEBP", quality=82, method=4)
    print(theme, W, "->", d, "frames:", N)

render("dark", 1600, 900, "dd")
render("light", 1600, 900, "dl")
render("dark", 900, 1350, "md")
render("light", 900, 1350, "ml")
