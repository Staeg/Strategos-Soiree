"""Turns a render into an engraved plate: ink lines that swell with the shade. plates.py in.png out.webp"""
import sys
import numpy as np
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB').resize((960, 960), Image.LANCZOS)
a = np.asarray(im, float) / 255; l = a @ [.35, .5, .15]; bg = np.asarray(Image.fromarray((np.clip(a.max(2) * 9, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), float) / 255
y, x = np.mgrid[0:960, 0:960]; l = np.clip(l ** .75 * 1.15, 0, 1)
w1 = .5 + .5 * np.sin((y + 14 * np.sin(x / 70) + l * 26) * 2 * np.pi / 9); w2 = .5 + .5 * np.sin((x * .7 + y * .7) * 2 * np.pi / 10)
dark = 1 - l; ink = np.clip((dark - w1 * .92) * 5, 0, 1); ink = np.maximum(ink, np.clip((dark - .55 - w2 * .5) * 6, 0, 1))
halo = .5 + .5 * np.sin((y + 5 * np.sin(x / 40)) * 2 * np.pi / 9); ink = ink * bg + (1 - bg) * np.clip((.42 - halo * .8) * 4, 0, 1) * .8
paper, black = np.array([236, 224, 194.]), np.array([44, 28, 16.])
wash = (1 - ink[..., None]) * (paper * (1 - .22 * bg[..., None]) + a * 255 * .22 * bg[..., None]) + ink[..., None] * black
Image.fromarray(np.clip(wash, 0, 255).astype('uint8')).resize((480, 480), Image.LANCZOS).save(sys.argv[2], quality=62, method=6)
