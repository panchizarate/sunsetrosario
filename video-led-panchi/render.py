"""Video loop para pantalla LED: logo PANCHI ZARATE, estética glitch / chrome / techno.
Fondo negro puro: todos los efectos se aplican sólo sobre el logo.

Salida: 1080x1920 (9:16), 30 fps, 60 s, sin audio, loop sin corte.
Uso:  python3 render.py [logo.png] [salida.mp4] [--preview]
Requiere: numpy, opencv-python-headless, Pillow, ffmpeg.

Todo el tiempo está sincronizado a 128 BPM: 60 s = 128 pulsos exactos,
así que el último cuadro empalma con el primero.
"""
import os
import subprocess
import sys
from multiprocessing import Pool

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
FPS = 30
DUR = 60.0
N = int(FPS * DUR)
BPM = 128
BEAT = 60.0 / BPM          # 0.46875 s
BAR = BEAT * 4             # 1.875 s
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf"
if not os.path.exists(FONT):
    FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"

LOGO_PATH = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else os.path.join(HERE, "logo.png")
G = {}  # recursos precalculados por proceso


# ---------------------------------------------------------------- utilidades
def smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def wrap_dist(t, c):
    """distancia temporal circular (para eventos que cruzan el loop)."""
    d = (t - c) % DUR
    return min(d, DUR - d)


def chrome_lut(v):
    """Gradiente de cromo clásico: cielo claro, horizonte oscuro, suelo cálido."""
    v = v % 1.0
    stops = np.array([0.00, 0.18, 0.40, 0.47, 0.50, 0.58, 0.75, 0.90, 1.00])
    cols = np.array([
        [250, 252, 255],
        [200, 215, 235],
        [120, 140, 170],
        [30, 34, 44],
        [8, 8, 12],
        [70, 62, 60],
        [170, 160, 155],
        [235, 232, 228],
        [250, 252, 255],
    ], np.float32) / 255.0
    out = np.empty(v.shape + (3,), np.float32)
    for c in range(3):
        out[..., c] = np.interp(v, stops, cols[:, c])
    return out


# ------------------------------------------------------------- precálculo
def setup():
    src = np.array(Image.open(LOGO_PATH).convert("L")).astype(np.float32) / 255.0
    ys, xs = np.where(src > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    crop = src[y0:y1 + 1, x0:x1 + 1]
    target_w = 900
    s = target_w / crop.shape[1]
    lw, lh = target_w, int(round(crop.shape[0] * s))
    m = cv2.resize(crop, (lw, lh), interpolation=cv2.INTER_CUBIC)
    m = np.clip((m - 0.08) / 0.84, 0, 1)
    pad = 80
    m = np.pad(m, pad)
    lh, lw = m.shape

    # relieve (bevel) a partir de la máscara
    hgt = cv2.GaussianBlur(m, (0, 0), 7) * 0.7 + cv2.GaussianBlur(m, (0, 0), 2.5) * 0.3
    gx = cv2.Sobel(hgt, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(hgt, cv2.CV_32F, 0, 1, ksize=3)
    k = 6.0
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(gx)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx, ny, nz = nx / nl, ny / nl, nz / nl

    yy, xx = np.mgrid[0:lh, 0:lw].astype(np.float32)
    G.update(dict(
        m=m, nx=nx, ny=ny, nz=nz, lw=lw, lh=lh,
        yn=(yy / lh), xn=(xx / lw),
        rim=np.clip(np.sqrt(gx * gx + gy * gy) * 4, 0, 1) * m,
        shadow=cv2.GaussianBlur(m, (0, 0), 18),
    ))

    # cinta de texto (marquee) – su ancho define el período del scroll
    font = ImageFont.truetype(FONT, 44)
    unit = "PANCHI ZARATE  //  "
    uw = int(font.getlength(unit))
    reps = W // uw + 3
    band = Image.new("L", (uw * reps, 70), 0)
    ImageDraw.Draw(band).text((0, 8), unit * reps, font=font, fill=255)
    G["band"] = np.array(band).astype(np.float32) / 255.0
    G["band_unit"] = uw

    hud = ImageFont.truetype(FONT, 26)
    G["hudfont"] = hud

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2)
    G["vign"] = np.clip(1.15 - r * 0.75, 0.25, 1)[..., None]
    G["scan"] = np.where((np.arange(H) % 3) == 0, 0.78, 1.0).astype(np.float32)[:, None, None]


# ------------------------------------------------------------- envolventes
def glitch_amount(t):
    g = 0.06
    # entrada / salida del loop: ruido fuerte que se resuelve
    d = wrap_dist(t, 0.0)
    g += 0.95 * (1 - smooth(d / 2.6))
    # ráfagas en los cambios de sección
    for c in (15.0, 30.0, 45.0):
        g += 0.75 * (1 - smooth(abs(t - c) / 0.7))
    # sección 3: glitch constante
    if 30 <= t < 45:
        g += 0.28
    # golpes rítmicos
    bp = (t % BAR) / BAR
    if 15 <= t < 45:
        g += 0.35 * np.exp(-bp * 14)
    beat_p = (t % BEAT) / BEAT
    if 30 <= t < 45 and int(t / BEAT) % 2 == 1:
        g += 0.25 * np.exp(-beat_p * 10)
    return float(min(g, 1.2))


def pulse(t):
    return float(np.exp(-((t % BEAT) / BEAT) * 6))


# ------------------------------------------------------------- capas
def background(t):
    img = np.zeros((H, W, 3), np.float32)
    # túnel de rectángulos: avanza 1 anillo por pulso (128 por loop -> empalma)
    pos = t / BEAT
    frac = pos % 1.0
    idx0 = int(pos)
    cx, cy = W / 2, H / 2 - 40
    hit = pulse(t)
    section_gain = 0.55 if t < 15 else (1.0 if t < 45 else 0.7)
    canvas = np.zeros((H, W), np.uint8)
    for i in range(14):
        z = (i + 1 - frac) * 0.55 + 0.12
        hw, hh = 620 / z, 1100 / z
        if hw > W * 1.6:
            continue
        a = np.clip(1.4 / (z + 0.4), 0, 1) * (0.25 + 0.35 * hit) * section_gain
        # cada 4º anillo más brillante (acento de compás)
        if (idx0 + i) % 4 == 0:
            a *= 1.8
        th = max(1, int(5 / z))
        cv2.rectangle(canvas, (int(cx - hw), int(cy - hh)), (int(cx + hw), int(cy + hh)),
                      int(min(255, a * 255)), th, cv2.LINE_AA)
    # líneas de fuga a las esquinas
    for (ex, ey) in ((0, 0), (W, 0), (0, H), (W, H)):
        cv2.line(canvas, (int(cx), int(cy)), (ex, ey), int(40 * section_gain), 2, cv2.LINE_AA)
    c = canvas.astype(np.float32) / 255.0
    glow = cv2.GaussianBlur(c, (0, 0), 6)
    lum = c + glow * 1.2
    tint = np.array([0.78, 0.86, 1.0], np.float32)
    img += lum[..., None] * tint
    # neblina central fría
    img += G["vign"] * 0.03
    return img


def chrome_logo(t, g):
    m, nx, ny, nz = G["m"], G["nx"], G["ny"], G["nz"]
    # coordenada de reflexión: posición vertical + normal -> ambiente desplazable
    drift = 0.08 * np.sin(2 * np.pi * t / DUR * 4) + 0.03 * np.sin(2 * np.pi * t / DUR * 15)
    v = G["yn"] * 0.85 - ny * 0.55 + nx * 0.12 + 0.05 + drift
    col = chrome_lut(v)
    # luz direccional + especular que barre en diagonal cada 2 compases
    L = np.array([-0.35, -0.55, 0.76], np.float32)
    L /= np.linalg.norm(L)
    diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
    col *= (0.55 + 0.6 * diff)[..., None]
    sweep_phase = (t % (BAR * 2)) / (BAR * 2)
    sp = -0.4 + sweep_phase * 2.0
    band = np.exp(-(((G["xn"] * 0.8 + G["yn"] * 0.45) - sp) / 0.05) ** 2)
    col += (band * 0.9)[..., None]
    col += (G["rim"] * 0.45)[..., None] * np.array([0.85, 0.95, 1.0], np.float32)
    # leve iridiscencia en los bordes cuando hay glitch
    if g > 0.3:
        col[..., 0] += G["rim"] * 0.25 * g
        col[..., 2] += G["rim"] * 0.35 * g
    return np.clip(col, 0, 1.6), m


def place(layer, alpha, scale, dx, dy, sx_mul=1.0):
    """Ubica una capa (centrada) en el cuadro con escala y desplazamiento."""
    lh, lw = alpha.shape
    sx = scale * sx_mul
    M = np.float32([[sx, 0, W / 2 - lw * sx / 2 + dx],
                    [0, scale, H / 2 - lh * scale / 2 + dy]])
    rgb = cv2.warpAffine(layer, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
    a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
    return rgb, a


def comp(base, rgb, a, gain=1.0):
    a = (a * gain)[..., None]
    return base * (1 - a) + rgb * a


# ------------------------------------------------------------- glitch
def glitch(img, g, rng, t, mask):
    if g <= 0.02:
        return img
    out = img
    # 1) separación RGB
    d = int(2 + g * 34 * rng.uniform(0.5, 1.0))
    if g > 0.1:
        out = out.copy()
        out[..., 0] = np.roll(img[..., 0], -d, axis=1)
        out[..., 2] = np.roll(img[..., 2], d, axis=1)
        out[..., 1] = np.roll(img[..., 1], int(d * 0.3), axis=0)
    # 2) cortes horizontales desplazados
    n_slices = int(g * 22 * rng.uniform(0.4, 1.0))
    for _ in range(n_slices):
        y = rng.integers(0, H)
        hgt = int(rng.integers(4, 10 + int(140 * g)))
        sh = int(rng.normal(0, 140 * g))
        out[y:y + hgt] = np.roll(out[y:y + hgt], sh, axis=1)
    # 3) bloques corruptos (copiados de otro lugar)
    n_blocks = int(g * 10 * rng.uniform(0.2, 1.0))
    for _ in range(n_blocks):
        bw, bh = int(rng.integers(40, 420)), int(rng.integers(16, 160))
        # sólo dentro de la zona del logo (el fondo queda negro)
        ylo, yhi = H // 2 - 420, H // 2 + 420 - bh
        x0, y0 = int(rng.integers(40, W - 40 - bw)), int(rng.integers(ylo, yhi))
        x1, y1 = int(rng.integers(40, W - 40 - bw)), int(rng.integers(ylo, yhi))
        blk = out[y1:y1 + bh, x1:x1 + bw].copy()
        if rng.random() < 0.4:
            blk = blk[..., ::-1]           # canal invertido
        if rng.random() < 0.3:
            blk = np.repeat(blk[:, :1], bw, axis=1)  # estirado (pixel smear)
        out[y0:y0 + bh, x0:x0 + bw] = blk
    # 4) estática digital
    if g > 0.45:
        k = (g - 0.45)
        noise = rng.random((H // 4, W // 4)).astype(np.float32)
        noise = cv2.resize(noise, (W, H), interpolation=cv2.INTER_NEAREST)
        mk = mask[..., None] * k
        out = out * (1 - mk * 0.6) + noise[..., None] * mk * 0.55
    return out


def hud(img, t, g):
    """Cintas de texto arriba/abajo + detalles técnicos."""
    band, uw = G["band"], G["band_unit"]
    # el texto recorre un número entero de unidades por loop -> empalma
    off_top = int((t / DUR) * uw * 6) % uw
    off_bot = (uw - int((t / DUR) * uw * 6) % uw) % uw
    bh = band.shape[0]
    top = band[:, off_top:off_top + W]
    bot = band[:, off_bot:off_bot + W]
    lvl = 0.55 + 0.35 * pulse(t) * (1 if 15 <= t < 45 else 0.4)
    yt, yb = 120, H - 120 - bh
    for y, strip in ((yt, top), (yb, bot)):
        img[y:y + bh] = img[y:y + bh] * (1 - strip[..., None] * lvl) + strip[..., None] * lvl * np.array([0.92, 0.95, 1.0])
        img[y - 14:y - 11] += 0.35
        img[y + bh + 10:y + bh + 13] += 0.35
    return img


def finish(img, t, rng):
    # bloom
    bright = np.clip(img - 0.75, 0, None)
    small = cv2.resize(bright, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), 6)
    img = img + cv2.resize(small, (W, H), interpolation=cv2.INTER_LINEAR) * 0.9
    img = img * G["scan"] * G["vign"]
    return img


# ------------------------------------------------------------- cuadro
def render(fi):
    if not G:
        setup()
    t = fi / FPS
    rng = np.random.default_rng(1000 + fi)
    g = glitch_amount(t)
    p = pulse(t)

    img = np.zeros((H, W, 3), np.float32)   # fondo negro puro

    col, m = chrome_logo(t, g)
    # escala: respiración lenta + golpe en sección 2/3
    beat_kick = p * (0.035 if 15 <= t < 45 else 0.012)
    base_scale = 1.0 + 0.02 * np.sin(2 * np.pi * t / DUR * 2)
    if 45 <= t < 60:
        base_scale += 0.06 * smooth((t - 45) / 2.0)
    scale = base_scale + beat_kick
    jx = rng.normal(0, 18 * g) if g > 0.2 else 0.0
    jy = rng.normal(0, 8 * g) if g > 0.2 else 0.0

    # giro tipo "flip" 3D (dos compases) en la sección 4
    sx_mul = 1.0
    if 52.5 <= t < 52.5 + BAR:
        ang = (t - 52.5) / BAR * 2 * np.pi
        sx_mul = np.cos(ang)
        if abs(sx_mul) < 0.04:
            sx_mul = 0.04 * (1 if sx_mul >= 0 else -1)

    # sombra/halo para despegar del fondo

    # ecos (sección 3): copias desplazadas en cian/magenta
    if 30 <= t < 45:
        bp = (t % BAR) / BAR
        spread = 120 + 160 * np.exp(-bp * 5)
        for k_, tint in ((-1, np.array([0.1, 0.9, 1.0])), (1, np.array([1.0, 0.15, 0.85]))):
            e_rgb = np.ones(m.shape + (3,), np.float32) * tint.astype(np.float32)
            ergb, ea = place(e_rgb, m, scale * 0.98, jx, jy + k_ * spread, 1.0)
            img = comp(img, ergb, ea, 0.22)

    # aparición: revelado por franjas al inicio del loop
    lrgb, la = place(col, m, scale, jx, jy, sx_mul if sx_mul > 0 else -sx_mul)
    if sx_mul < 0:  # cara trasera: oscurecida
        lrgb = lrgb * 0.55
    reveal = smooth(t / 2.2) if t < 3 else (1 - smooth((t - 58.4) / 1.6) * 0.85 if t > 58.4 else 1.0)
    if reveal < 1.0:
        rows = (rng.random(H // 8) < reveal).astype(np.float32)
        rows = np.repeat(rows, 8)[:H, None]
        la = la * np.maximum(rows, reveal * 0.3)
    # flash del logo (sección 3, cada 2 compases): cromo invertido sólo en el logo
    if 30 <= t < 45 and (t % (BAR * 2)) < 2.0 / FPS:
        lrgb = 1.0 - np.clip(lrgb, 0, 1) * 0.9
    img = comp(img, lrgb, la)

    zone = cv2.dilate(la, np.ones((41, 41), np.uint8))
    img = glitch(img, g, rng, t, zone)
    img = finish(img, t, rng)
    return (np.clip(img, 0, 1) * 255).astype(np.uint8)


def main():
    preview = "--preview" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out = args[1] if len(args) > 1 else os.path.join(HERE, "panchi_zarate_LED_1080x1920_60s.mp4")
    if preview:
        setup()
        for ts in (0.3, 4, 10, 16, 22, 30.1, 33, 38, 47, 52.9, 59.5):
            fi = int(ts * FPS)
            Image.fromarray(render(fi)).save(os.path.join(HERE, f"preview_{ts:05.1f}.jpg"), quality=88)
        return
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high",
           "-pix_fmt", "yuv420p", "-g", str(FPS * 2), "-movflags", "+faststart", "-an", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(os.cpu_count(), initializer=setup) as pool:
        for i, frame in enumerate(pool.imap(render, range(N), chunksize=4)):
            proc.stdin.write(frame.tobytes())
            if i % 150 == 0:
                print(f"{i}/{N}", flush=True)
    proc.stdin.close()
    proc.wait()
    print("listo:", out)


if __name__ == "__main__":
    main()
