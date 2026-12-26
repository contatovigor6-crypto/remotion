"""How a row of slabs falls, worked out from the geometry: the top edge of a slab always touches
the back of the next one. The rhythm is an input, so the row can follow music."""

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from renderer import SLAB, axes, color, texture

RED, IVORY, INK = '#E12A06', '#F5EDE1', '#120E0B'
W, H, T, R = 0.9, 1.6, 0.17, 0.075  # width, height, thickness, radius of the corners
FONT = str(Path(__file__).parents[3] / 'public/domino/mona-sans.ttf')
CAP_HEIGHT = 0.729


def reach(angle, p, h, t):
    """How far a slab has fallen when the next one, `p` further on, has fallen by `angle`"""
    return angle + math.asin(max(-1.0, min(1.0, (p * math.cos(angle) - t) / h)))


class Wave:
    """How far slabs have fallen some time after they were hit. `step` seconds pass from slab to slab."""

    def __init__(self, p, step, h=H, t=T, n=4000):
        first, self.rest = math.asin((p - t) / h), math.acos(t / p)
        self.dt = 1 / 960

        def angle(time):
            k = int(time / step)
            a = first * (time / step - k)
            for _ in range(k):
                a = reach(a, p, h, t)
                if self.rest - a < 1e-4:
                    return self.rest
            return min(a, self.rest)

        self.angles = np.array([angle(i * self.dt) for i in range(n)])

    def __call__(self, time):
        return np.interp(time, np.arange(len(self.angles)) * self.dt, self.angles, left=0.0)


class Drop:
    """A slab that is pushed like the others, but that nothing stops before the floor"""

    def __init__(self, p, step):
        a, v = 0.0, math.asin((p - T) / H) / step
        self.dt = 1 / 960
        angles, bounces = [], 0
        for _ in range(5000):
            angles.append(a)
            v += 1.5 * 9.8 / H * math.sin(a + 0.02) * self.dt
            a += v * self.dt
            if a >= math.pi / 2:
                a = math.pi / 2
                v = -v * 0.2 if bounces < 3 and v > 0.25 else 0.0
                bounces += 1
        self.angles = np.array(angles)

    def __call__(self, time):
        return np.interp(time, np.arange(len(self.angles)) * self.dt, self.angles, left=0.0)


def slabs(n, uv, body='#F4ECDF', w=W, h=H, t=T, r=R, rough=0.5, spec=0.04):
    a = np.zeros(n, SLAB)
    a['w'], a['h'], a['t'], a['r'], a['rough'], a['spec'] = w, h, t, r, rough, spec
    a['body'] = color(body)
    a['front'] = a['back'] = uv
    return a


def font(size, weight, width):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([width, weight])
    return f


def cells(n, columns):
    """The rectangles of an atlas with n pictures -> u0 v0 u1 v1 for each"""
    rows = -(-n // columns)
    at = [(i % columns, i // columns) for i in range(n)]
    return np.array([(x / columns, 1 - (y + 1) / rows, (x + 1) / columns, 1 - y / rows) for x, y in at], 'f4')


def numbers(n, px, columns):
    """The faces of the slabs: "CENA" and a number -> texture, rectangles"""
    w, h = px, round(px * H / W)
    image = Image.new('RGBA', (w * columns, h * -(-n // columns)), INK + '00')
    d = ImageDraw.Draw(image)
    for i in range(n):
        x, y, text = i % columns * w, i // columns * h, str(i + 1)
        size = int(px / W * 0.92)
        f = font(size, 900, 110)
        box = d.textbbox((0, 0), text, font=f)
        while box[2] - box[0] > w * 0.84:
            size -= 4
            f = font(size, 900, 110)
            box = d.textbbox((0, 0), text, font=f)
        u = px / W
        at = (x + w / 2 - (box[0] + box[2]) / 2, y + u * 0.56 - (box[1] + box[3]) / 2)
        d.text(at, text, font=f, fill=INK)
        d.text((x + u * 0.075, y + u * 0.075), 'CENA', font=font(int(u * 0.088), 700, 125), fill=INK)
    return texture(image), cells(n, columns)


def fitted(d, left, y, right, text, cap, ink):
    """Draws a line of capitals as wide as the block: the letters get wider first, then bigger.
    The same as `fitLine` in ../type.ts. -> the height of the capitals"""

    def width(size, stretch):
        box = d.textbbox((0, 0), text, font=font(size, 900, stretch))
        return box[2] - box[0]

    size, wanted = cap / CAP_HEIGHT, right - left
    narrow, wide = 75.0, 125.0
    for _ in range(12):
        middle = (narrow + wide) / 2
        if width(int(size), middle) < wanted:
            narrow = middle
        else:
            wide = middle
    f = font(int(size * wanted / width(int(size), narrow)), 900, narrow)
    _, top, _, bottom = d.textbbox((0, 0), 'H', font=f)
    d.text((left - d.textbbox((0, 0), text, font=f)[0], y - top), text, font=f, fill=ink)
    return bottom - top


class Row:
    """A straight row of numbered slabs, and the wave that runs through it"""

    p = 1.05  # from slab to slab
    step = 0.125  # the same in seconds
    n = 40
    px = 420  # how wide the picture of a slab is
    columns = 8

    def __init__(self):
        self.texture, self.uv = numbers(self.n, self.px, self.columns)
        self.slabs = slabs(self.n, self.uv)
        self.wave = Wave(self.p, self.step)

    def places(self, time):
        i = np.arange(self.n)
        return axes(np.c_[0 * i, i * self.p, 0 * i], 0.0, self.wave(time - i * self.step))
