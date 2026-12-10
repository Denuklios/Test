#!/usr/bin/env python3
"""Erzeugt die Oberflächen für die Website (Holz, Stoff, Laser-Motiv) – rein rechnerisch, keine fremden Bilder.
Aufruf: python3 website-quelle/aufnahme/texturen.py"""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'website', 'media')
rng = np.random.default_rng(7)


def noise(h, w, cell):
    gh, gw = h // cell + 3, w // cell + 3
    g = rng.random((gh, gw)).astype(np.float32)
    img = Image.fromarray((g * 255).astype(np.uint8)).resize((gw * cell, gh * cell), Image.BICUBIC)
    return np.asarray(img, np.float32)[:h, :w] / 255.0


def fbm(h, w, base, octaves=5):
    s, a, tot = np.zeros((h, w), np.float32), 1.0, 0.0
    c = base
    for _ in range(octaves):
        s += noise(h, w, max(c, 1)) * a
        tot += a
        a *= .5
        c //= 2
    return s / tot


def wood(w=2048, h=1024):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    warp = (fbm(h, w, 512, 3) - .5) * 220 + (fbm(h, w, 128, 3) - .5) * 40
    rings = (y + warp + np.sin(x / 700.0) * 30) / 40.0
    rings += (fbm(h, w, 256, 2) - .5) * 1.5
    f = rings - np.floor(rings)
    t = np.clip(f, 0, 1) ** 6 * .9 + np.exp(-((f - .97) ** 2) / .002) * .3
    pores = noise(h, w, 2)
    pores = np.asarray(Image.fromarray((pores * 255).astype(np.uint8)).resize((w // 60, h // 2), Image.BILINEAR).resize((w, h), Image.BICUBIC), np.float32) / 255
    big = fbm(h, w, 512, 3)
    light = np.array([228, 200, 160], np.float32)
    dark = np.array([186, 136, 90], np.float32)
    m = np.clip(t * .55 + (pores - .5) * .35 + (big - .5) * .45 + .12, 0, 1)[..., None]
    col = light * (1 - m) + dark * m
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'wood.jpg'), quality=86, optimize=True, progressive=True)


def fabric(w=1024, h=1024):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    p = 5.0  # Fadenabstand in Pixeln (Köperbindung)
    diag = np.sin(np.pi * (x + y * 2) / (p * 2)) * .5 + .5
    warp_t = np.sin(np.pi * x / p) ** 2
    weft = np.sin(np.pi * y / p) ** 2
    weave = diag * .6 + warp_t * .25 + weft * .15
    slub = fbm(h, w, 64, 3)
    yarn = noise(h, w, 2)
    v = .80 + weave * .14 + (slub - .5) * .05 + (yarn - .5) * .07
    base = np.array([228, 221, 206], np.float32)
    col = base * v[..., None]
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'fabric.jpg'), quality=84, optimize=True, progressive=True)


def motif(w=900, h=600):
    """Berglandschaft mit Sonne und Nebel – als Graustufen-Foto-Ersatz für die Laser-Gravur."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    sky = 0.92 - (y / h) * 0.35
    sun = np.exp(-(((x - w * .68) ** 2 + (y - h * .30) ** 2) / (2 * (h * .07) ** 2)))
    halo = np.exp(-(((x - w * .68) ** 2 + (y - h * .30) ** 2) / (2 * (h * .25) ** 2)))
    img = np.clip(sky + sun * .5 + halo * .12, 0, 1)
    ridges = [(.42, .55, 180, .30, .72), (.52, .35, 120, .45, .55), (.63, .22, 80, .62, .38), (.76, .12, 50, .80, .18)]
    for i, (base, amp, cell, fog, tone) in enumerate(ridges):
        n = fbm(1, w, cell, 5)[0]
        n2 = fbm(1, w, cell // 4 + 1, 3)[0]
        top = h * (base - amp * (n - .5) * 1.2 - (n2 - .5) * .06)
        mask = y > top[None, :]
        depth = np.clip((y - top[None, :]) / (h * .5), 0, 1)
        tex = fbm(h, w, 24, 4)
        rim = np.exp(-(y - top[None, :]) / (h * .015))
        shade = tone + (tex - .5) * .22 - depth * .12 + rim * .18
        val = shade * (1 - fog) + fog * .85 * (1 - depth * .6)
        img = np.where(mask, val, img)
    # Bäume im Vordergrund
    for k in range(60):
        cx = rng.random() * w
        bh = h * (.10 + rng.random() * .16)
        by = h * (.95 + rng.random() * .05)
        cw = bh * .28
        rel = (y - (by - bh)) / bh
        saw = (rel * 5) % 1.0
        inside = (y < by) & (y > by - bh) & (np.abs(x - cx) < (rel * .6 + saw * .4) * cw)
        img = np.where(inside, .05 + rng.random() * .07, img)
    img = np.clip(img, 0, 1)
    Image.fromarray((img * 255).astype(np.uint8), 'L').save(os.path.join(OUT, 'motif.png'), optimize=True)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    wood(); fabric(); motif()
    for f in ('wood.jpg', 'fabric.jpg', 'motif.png'):
        print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
