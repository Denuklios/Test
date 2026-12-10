#!/usr/bin/env python3
"""Rechnet die Laser-Bahnen für den Hero (Umriss + Füll-Schraffur der drei Wörter) aus der Schrift Anton.
Wird von build.py aufgerufen; schreibt website/media/hero-<sprache>.json"""
import json
import os

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

HERE = os.path.dirname(__file__)
FONT = os.path.join(HERE, '..', 'fonts', 'Anton-Regular.ttf')
W, H = 2000, 1000          # Platte in Einheiten (~ Pixel der Brenn-Textur)
MARGIN_X, TOP, LINE_H, CAP = 130, 105, 290, 255
MAXW = 1080
HATCH = 5


class Flat(BasePen):
    def __init__(self, gs):
        super().__init__(gs)
        self.contours, self.cur = [], []

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for i in range(1, 7):
            t = i / 6
            a = (1 - t) ** 2
            b = 2 * (1 - t) * t
            c = t * t
            self.cur.append((a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]))

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for i in range(1, 9):
            t = i / 8
            mt = 1 - t
            self.cur.append((mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0],
                             mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1]))

    def _closePath(self):
        if len(self.cur) > 2:
            self.contours.append(self.cur + [self.cur[0]])
        self.cur = []

    _endPath = _closePath


def word(font, text):
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
    capH = font['OS/2'].sCapHeight or 1434
    x, out = 0, []
    for ch in text:
        g = cmap.get(ord(ch))
        if not g:
            continue
        pen = Flat(gs)
        gs[g].draw(pen)
        for c in pen.contours:
            out.append([(x + px, py) for px, py in c])
        x += hmtx[g][0] + 20
    return out, x, capH


def hatch(contours, y0, y1, step):
    segs, k = [], 0
    y = y0 + step / 2
    while y < y1:
        xs = []
        for c in contours:
            for (ax, ay), (bx, by) in zip(c, c[1:]):
                if (ay <= y < by) or (by <= y < ay):
                    xs.append(ax + (y - ay) * (bx - ax) / (by - ay))
        xs.sort()
        row = [(xs[i], xs[i + 1]) for i in range(0, len(xs) - 1, 2)]
        if k % 2:
            row = [(b, a) for a, b in reversed(row)]
        segs += [[round(a), round(y), round(b), round(y)] for a, b in row if abs(b - a) > 1]
        y += step
        k += 1
    return segs


def build(lines, out):
    font = TTFont(FONT)
    res = []
    words = [word(font, t.upper()) for t in lines]
    s = min(CAP / words[0][2], MAXW / max(w for _, w, _ in words))
    for i, (cs, wd, capH) in enumerate(words):
        base = TOP + i * LINE_H + capH * s
        pcs = [[(MARGIN_X + px * s, base - py * s) for px, py in c] for c in cs]
        ys = [p[1] for c in pcs for p in c]
        top, bot = min(ys) - 1, max(ys) + 1
        res.append({
            'o': [[v for p in c for v in (round(p[0], 1), round(p[1], 1))] for c in pcs],
            'h': hatch(pcs, top, bot, HATCH),
        })
    # Logo rechts: drei Balken (StickStudio, FräsStudio, LaserStudio), voll ausgebrannt
    bw, bh, gap, cx, cy = 92, 430, 34, 1570, 480
    x0 = cx - (3 * bw + 2 * gap) / 2
    for i in range(3):
        x = x0 + i * (bw + gap)
        r = 22
        import math
        poly = []
        for (ccx, ccy, a0) in ((x + bw - r, cy - bh / 2 + r, -90), (x + bw - r, cy + bh / 2 - r, 0), (x + r, cy + bh / 2 - r, 90), (x + r, cy - bh / 2 + r, 180)):
            for k in range(7):
                t = math.radians(a0 + k * 15)
                poly.append((ccx + r * math.cos(t), ccy + r * math.sin(t)))
        poly.append(poly[0])
        res.append({'o': [[v for p in poly for v in (round(p[0], 1), round(p[1], 1))]], 'h': hatch([poly], cy - bh / 2 - 1, cy + bh / 2 + 1, HATCH)})
    with open(out, 'w') as f:
        json.dump({'w': W, 'h': H, 'l': res}, f, separators=(',', ':'))


if __name__ == '__main__':
    import sys
    sys.path.insert(0, HERE)
    from texte import SPRACHEN
    for T in SPRACHEN:
        o = os.path.join(HERE, '..', 'website', 'media', f'hero-{T["lang"]}.json')
        build(T['hero_lines'], o)
        print(o, os.path.getsize(o) // 1024, 'KB')
