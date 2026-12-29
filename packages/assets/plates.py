"""Engraves the card plates from photographs of the models: python plates.py <shots-dir>. Line weight follows shade; lines bend over form."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/src/plates')
# name: photograph, centre and half-width of the crop (shares of the picture), line angle
PLATES = {'duchess': ('q1', .50, .40, .44, 24), 'snuff': ('sn', .235, .265, .135, -28), 'waxseal': ('p2', .50, .56, .36, 18), 'rekindle': ("q4", .50, .52, .46, -20), 'reliquary': ('r1', .52, .42, .46, 22)}
N = 1440
def blur(a, r): return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
for name, (f, cx, cy, h, ang) in PLATES.items():
    im = Image.open(f'{SRC}/{f}.png').convert('RGB'); w, H = im.size; r = h * min(w, H); im = im.crop((int(cx * w - r), int(cy * H - r), int(cx * w + r), int(cy * H + r))).resize((N, N), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255; halo = (a[..., 0] - a[..., 2] > .62 * a[..., 0]) * (a[..., 1] < .52) * (a[..., 1] > .24 * a[..., 0]); a = a * (1 - blur(np.float32(halo) * np.float32(blur(np.float32(halo), 9) > .75), 4)[..., None]); L = (a * [.40, .42, .18]).sum(2); L = blur(L, 1.6); L = np.clip((L - .015) / .70, 0, 1) ** .62; soft = blur(L, 14)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32); t = np.deg2rad(ang); u = x * np.sin(t) + y * np.cos(t); v = x * np.cos(t) - y * np.sin(t) * -1
    bg = (blur(np.float32(L < .035), 10) > .72)
    P = 10.5
    l1 = np.abs(((u + soft * 95) / P) % 1 - .5) * 2; l2 = np.abs((((x * np.sin(t + 1.15) + y * np.cos(t + 1.15)) - soft * 60) / P) % 1 - .5) * 2
    dark = 1 - L; ink = np.clip((dark * 1.05 - l1) * 5 + .4, 0, 1) * (dark > .10); ink = np.maximum(ink, np.clip(((dark - .52) * 1.7 - l2) * 5 + .3, 0, 1))
    gx = np.abs(np.gradient(L, axis=1)) + np.abs(np.gradient(L, axis=0)); edge = np.clip((blur(np.clip(gx * 6, 0, 1), 1.2) - .16) * 4, 0, 1); ink = np.maximum(ink, edge)
    d = np.hypot(x - N / 2, (y - N * .46)); rays = np.abs((np.arctan2(y - N * .46, x - N / 2) * 72 / np.pi) % 1 - .5) * 2; back = np.clip((.30 + .42 * np.clip(d / N * 1.5, 0, 1) - rays) * 5 + .4, 0, 1)
    ink = np.where(bg, back, ink)
    paper = np.array([233, 219, 184], np.float32); black = np.array([31, 20, 13], np.float32); out = paper * (1 - ink[..., None]) + black * ink[..., None]
    Image.fromarray(np.uint8(out)).resize((480, 480), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=62, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
