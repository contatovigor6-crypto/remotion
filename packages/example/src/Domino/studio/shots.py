"""The shots of the film. Every shot is a function of the frame, and returns what the studio needs."""

import math

import numpy as np
from PIL import Image, ImageDraw

from dominoes import (
    INK,
    IVORY,
    RED,
    Drop,
    H,
    Row,
    T,
    Wave,
    cells,
    fitted,
    font,
    numbers,
    reach,
    slabs,
)
from renderer import DECAL, axes, color, eye, texture

PRINT = '#C81A00'  # The red of the letters. Under the lamps it looks like RED.
LOOK = dict(
    floor=RED,
    floorSpec=0.006,
    floorRough=0.6,
    sky='#FFE9DC',
    skyGain=0.3,
    skyTop='#FFF4EC',
    skyTopGain=0.4,
    back=RED,  # what lies behind the fog
    backGain=0.36,
    fog=(13, 30),
    bevel=0.02,
    bleed=0.5,  # how much of its colour the floor throws back at the slabs
)


def ease(x, a, b):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def arrive(x, a, b):
    return 1 - (1 - np.clip((x - a) / (b - a), 0, 1)) ** 5


def lerp(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t


class Hook(Row):
    """Alongside the wave, close to the slabs. The upper half stays empty for the question."""

    def __call__(self, f):
        time = f / 30 + 0.25
        y = time / self.step * self.p
        return dict(
            slabs=self.slabs,
            xf=self.places(time),
            tex=[self.texture],
            look=LOOK,
            lights=[
                ((-3.4, y - 7, 4.4), (0, y + 1.4, 0.9), 2.4, 2.4, '#FFF3E4', 560),
                ((6, y + 8, 4.5), (0, y + 2, 0.6), 3, 3, '#FFE6DA', 150),
            ],
            cam=eye((2.75, y - 3.3, 1.62), (0.18, y + 0.55, 1.62), 44, 0.03, 4.4, roll=-2),
        )


class Front(Row):
    """The wave comes towards us."""

    def __call__(self, f):
        time = f / 30 + 1.25
        y = time / self.step * self.p
        return dict(
            slabs=self.slabs,
            xf=self.places(time),
            tex=[self.texture],
            look=LOOK,
            lights=[
                ((4.2, y + 11, 4.4), (0, y + 1.4, 0.8), 2.4, 2.4, '#FFF3E4', 640),
                ((-6, y - 6, 4.5), (0, y + 2, 0.6), 3, 3, '#FFE6DA', 150),
            ],
            cam=eye((1.9, y + 6.2, 2.3), (0.05, y + 0.8, 1.75), 42, 0.03, 5.0, roll=2),
        )


class Side(Row):
    """One slab knocks over the next, seen from the side."""

    step = 0.25
    n = 24
    px = 200

    def __call__(self, f):
        y = 2.25 / self.step * self.p + (f / 30 - 0.25) * 1.6
        return dict(
            slabs=self.slabs,
            xf=self.places(f / 30 + 2),
            tex=[self.texture],
            look={**LOOK, 'fog': (7, 13)},
            lights=[
                ((5.5, y - 5.5, 5.5), (0, y + 0.4, 0.8), 2.4, 2.4, '#FFF3E4', 620),
                ((-6, y + 6, 4.5), (0, y + 1, 0.6), 3, 3, '#FFE6DA', 150),
            ],
            cam=eye((4.6, y - 0.9, 1.15), (0, y + 0.25, 1.42), 38, 0.03, 4.7),
        )


class Curve:
    """The row winds away into the dark."""

    frames = 30
    p = 0.92
    step = 0.0625

    def __init__(self):
        v = np.linspace(0, 1, 4000)
        x, y = -2.1 * np.sin(v * math.pi * 4) * (0.55 + 0.45 * v), 30 * v - 3
        # a slab every p along this line, facing the way it goes
        length = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]
        at = np.arange(0, length[-1], self.p)
        dx = np.interp(at + 0.02, length, x) - np.interp(at - 0.02, length, x)
        dy = np.interp(at + 0.02, length, y) - np.interp(at - 0.02, length, y)
        self.at = np.c_[np.interp(at, length, x), np.interp(at, length, y), 0 * at]
        self.heading = np.arctan2(-dx, dy)
        self.texture, uv = numbers(len(at), 260, 10)
        self.slabs = slabs(len(at), uv)
        self.wave = Wave(self.p, self.step)

    def __call__(self, f):
        fall = self.wave(f / 30 + 0.25 - np.arange(len(self.at)) * self.step)
        return dict(
            slabs=self.slabs,
            xf=axes(self.at, self.heading, fall),
            tex=[self.texture],
            look={**LOOK, 'fog': (11, 24)},
            lights=[
                ((-5, -5, 7), (0, 5, 0.5), 3, 3, '#FFF3E4', 900),
                ((7, 14, 6), (0, 7, 0.6), 3, 3, '#FFE6DA', 220),
            ],
            cam=eye(lerp((0, -4.6, 5.0), (0, -4.0, 4.8), f / self.frames), (0, 6, 2.75), 48, 0.02, 9),
        )


class Gap(Row):
    """One long take: the row stops at a gap, the light goes out, a lamp comes on, the gap is closed, the row
    runs on. While nothing moves only the light and the focal length change: see `mix` and `scale`."""

    step = 0.25
    before = 9  # slabs in front of the gap
    n = 22
    px = 460
    columns = 6
    gap = 1.9

    def __init__(self, last, still, dark, lamp, rewind, close, go):
        """last: the slab in front of the gap is hit. still: from here to `rewind` nothing moves."""
        super().__init__()
        self.last, self.still, self.dark, self.lamp = last, still, dark, lamp
        self.rewind, self.close, self.go = rewind, close, go
        self.drop = Drop(self.p, self.step)
        self.tip = (self.before - 1) * self.p + H  # where the last slab ends when it lies
        self.foot = self.before * self.p + self.gap  # where the next one stands
        self.middle = (self.before - 1) * self.p + H * 0.5 + self.gap * 0.5 + 0.3
        # the name of the gap, written on the floor
        image = Image.new('RGBA', (1600, 240), RED + '00')
        fitted(ImageDraw.Draw(image), 10, 24, 1590, 'TEMPO MORTO', 180, RED)
        self.label = texture(image)

    def fall(self, f):
        i, last = np.arange(self.n), self.before - 1
        if f >= self.go:
            return self.wave((f - self.go) / 30 - 0.02 + (last - i) * self.step)
        # the request winds the time back to just before the last slab was hit
        time = (f - self.last) / 30
        if f >= self.rewind:
            time = lerp(1.1, -0.02, ease(f, self.rewind, self.rewind + 18))
        angles = np.zeros(self.n)
        angles[last] = self.drop(time)
        for k in range(last - 1, -1, -1):
            if angles[k + 1] > 0:
                angles[k] = reach(float(angles[k + 1]), self.p, H, T)
            else:
                angles[k] = self.wave(time + (last - k) * self.step)
        return angles

    def mix(self, f):
        """How much of each state shows: colour, grey, dark, lamp"""
        back = ease(f, self.go - 2, self.go + 6)
        grey = ease(f, self.last + 14, self.last + 34)
        off = ease(f, self.dark, self.dark + 4)
        on = ease(f, self.lamp, self.lamp + 5)
        states = np.array([1 - grey, grey * (1 - off), grey * off * (1 - on), grey * off * on])
        return states * (1 - back) + np.array([back, 0, 0, 0])

    def scale(self, f):
        """The focal length grows slowly"""
        return 1 + 0.1 * ease(f, self.still - 20, self.rewind)

    def __call__(self, f, state=None):
        """state: shows only this one of the four states, and keeps the focal length"""
        i, y = np.arange(self.n), self.middle
        full, _, dark, lamp = self.mix(f) if state is None else np.eye(4)[state]
        off = dark + lamp
        left = 1 - arrive(f, self.close, self.close + 12)  # of the gap
        run = max(0, f - self.go) / 30 * 2.2  # the camera follows
        floor = lerp(color('#6F6862'), color(RED), full)
        # the label is squeezed to nothing when the gap closes
        far = self.foot - self.gap * (1 - left) - 0.16
        near = min(self.tip + 0.1, far - 0.02)
        label = np.zeros(1, DECAL)
        label['c'], label['a'] = (0.4, (near + far) / 2), (1.28, 0)
        label['b'] = (0, max(0.01, (far - near) / 2))
        label['opacity'], label['tex'] = lamp * (left > 0.03), 1
        fov = 2 * math.degrees(
            math.atan(math.tan(math.radians(21)) / (self.scale(f) if state is None else 1))
        )
        return dict(
            slabs=self.slabs,
            xf=axes(
                np.c_[0 * i, i * self.p + (i >= self.before) * self.gap * left, 0 * i], 0.0, self.fall(f)
            ),
            tex=[self.texture, self.label],
            look={
                **LOOK,
                'fog': (8.8, 10.8),
                'floor': floor,
                'back': floor,
                'skyGain': LOOK['skyGain'] * (1 - 0.8 * off),
                'skyTopGain': LOOK['skyTopGain'] * (1 - 0.8 * off),
                'backGain': LOOK['backGain'] * (1 - 0.75 * off),
            },
            lights=[
                (
                    (-4.6, y - 7.4 + run, 5.4),
                    (0, y + 0.8 + run, 0.7),
                    2.6,
                    2.6,
                    '#FFF3E4',
                    520 * (1 - 0.97 * off),
                ),
                ((6, y + 6 + run, 4.5), (0, y + run, 0.6), 3, 3, '#FFE6DA', 120 * (1 - 0.8 * off)),
                ((0.2, y - 0.3, 6), (0, y, 0), 0.5, 0.5, '#FFF1DF', 1 + 210 * lamp),
            ],
            cam=eye((1.95, y - 6.7 + run, 4.8), (0.4, y + 0.35 + run, 1.12), fov, 0.025, 7.2),
            decals=label if lamp > 0 else None,
        )


class Proof(Row):
    """The slabs carry pictures of this film, in its order. The camera hardly moves, so that they can be read."""

    frames = 60
    step = 0.25
    n = 22
    first = 5  # the slab with the first picture

    def __init__(self, pictures):
        w, h, columns, border = 720, 1280, min(8, len(pictures)), 40
        image = Image.new('RGB', (w * columns, h * -(-len(pictures) // columns)), IVORY)
        for i, picture in enumerate(pictures):
            inner = picture.convert('RGB').resize((w - 2 * border, h - 2 * border), Image.LANCZOS)
            image.paste(inner, (i % columns * w + border, i // columns * h + border))
        self.texture = texture(image)
        uv = cells(len(pictures), columns)[(np.arange(self.n) - self.first) % len(pictures)]
        self.slabs = slabs(self.n, uv)
        self.wave = Wave(self.p, self.step)

    def __call__(self, f):
        y = 9.5 + 1.1 * f / self.frames
        return dict(
            slabs=self.slabs,
            xf=self.places(f / 30 + 1.25),
            tex=[self.texture],
            look={**LOOK, 'fog': (8.2, 11.1)},
            lights=[
                ((-3.6, y - 7.4, 5.4), (0, y + 0.4, 0.7), 2.4, 2.4, '#FFF3E4', 440),
                ((6, y + 6, 4.5), (0, y + 1, 0.6), 3, 3, '#FFE6DA', 150),
            ],
            cam=eye((1.6, y - 7, 6), (0.35, y - 1.2, 2.2), 42, 0.02, 6.8),
        )


class Field:
    """Hundreds of slabs. They fall from the top to the bottom, and what they leave is a sentence."""

    frames = 180
    width, height = 10.8, 19.2
    columns, rows = 27, 48
    p = 0.44

    def __init__(self, lines, up):
        """lines: when each line of the poster is said. up: when the camera rises."""
        self.up = up
        poster = Image.new('RGB', (1080, 1920), IVORY)
        d = ImageDraw.Draw(poster)
        d.text((64, 270), 'EU ENSINO', font=font(100, 850, 125), fill=PRINT)
        y, edges = 366, []
        for text, cap, space, ink in (
            ('COMO EDITAR', 130, 40, INK),
            ('UM BOM', 160, 38, INK),
            ('VÍDEO', 160, 82, INK),
            ('COM O CLAUDE', 80, 44, PRINT),
        ):
            y += space
            y += fitted(d, 70, y, 1010, text, cap, ink)
            edges.append(y)
        self.texture = texture(poster)

        # two more columns on each side, for the moment when the camera is not yet straight above
        across = np.arange(-2, self.columns + 2)
        column, row = (a.ravel() for a in np.meshgrid(across, np.arange(self.rows)))
        cell = self.width / self.columns
        w, h, t = cell * 0.93, 0.7, 0.06
        x, y = -self.width / 2 + (column + 0.5) * cell, self.height + 0.6 - row * self.p
        self.at = np.c_[x, y, 0 * x]
        self.wave = Wave(self.p, 1 / 60, h, t, 2000)
        # every slab carries the part of the poster on which it comes to lie
        top = y + t * math.cos(self.wave.rest)
        uv = np.zeros((len(x), 4), 'f4')
        uv[:, 0], uv[:, 2] = (x + w / 2) / self.width + 0.5, (x - w / 2) / self.width + 0.5
        uv[:, 1], uv[:, 3] = top / self.height, (top - h * math.sin(self.wave.rest)) / self.height
        self.slabs = slabs(len(x), uv, IVORY, w, h, t, 0.03, 0.75, 0.015)
        self.slabs['front'] = 0
        # the wave passes every line of the poster when it is said
        como, editar, bom, video = lines
        times = [como - 13, como - 3, editar + 5, bom + 6, video + 6, video + 14, video + 32]
        self.hit = np.interp((1 - y / self.height) * 1920, [-60, 366, *edges, 1990], times)
        self.hit += 2.2 * np.abs(x / self.width * 2) ** 2

    def __call__(self, f):
        # The camera travels first and rises after that. Otherwise the rows pass so fast that the picture flickers.
        start, end = self.up
        u = ease(f, start + 3, end)
        w = ease(u, 0, 0.6)
        elevation, distance = math.radians(lerp(8.3, 88.8, u)), lerp(8.2, 26.38, ease(f, start + 1, end - 7))
        target = lerp((0, 5.2, 0.5), (0, 9.6, 0), ease(f, start - 15, end - 6))
        position = target + distance * np.array([0, -math.cos(elevation), math.sin(elevation)])
        position[1] += 1.8 * (1 - u) * f / self.frames
        return dict(
            slabs=self.slabs,
            xf=axes(self.at, math.pi, self.wave((f - self.hit) / 30)),
            tex=[self.texture],
            look={**LOOK, 'fog': tuple(lerp((7, 17), (60, 90), w)), 'bevel': 0.012},
            lights=[
                (lerp((-10, 3, 13), (-11, 11, 13), w), (0, 9, 0), 4, 4, '#FFF3E4', lerp(1500, 1650, w)),
                (lerp((7, -4, 5), (9, -9, 19), w), (0, 7.5, 0), 5, 5, '#FFEFE2', lerp(160, 950, w)),
            ],
            cam=eye(position, target, 40, 0.02 * (1 - u), distance),
        )


class Names:
    """Big slabs, face to face. Each one drops to show the next, the last one stays."""

    p = 2.05
    # what they say in small letters, then text, height and the space above for every line
    faces = (
        ('PARA O', ('SEU', 230, 0), ('NEGÓCIO', 250, 90)),
        ('PARA O', ('SEU', 230, 0), ('PERFIL', 250, 44)),
        ('PARA OS', ('SEUS', 230, 0), ('CLIENTES', 250, 44)),
        (None, ('A PRÓXIMA', 190, 70), ('PEÇA', 230, 44), ('É SUA', 230, 104)),
        (None, ('TOQUE NO', 150, 24), ('BOTÃO', 170, 74), ('E ME CHAME', 150, 40), ('NO WHATSAPP', 150, 40)),
    )

    def __init__(self, falls):
        """falls: when each slab but the last one is pushed"""
        self.falls = falls
        self.rest = falls[-1] + 32  # from here on nothing moves
        n = len(self.faces)
        image = Image.new('RGB', (1080 * n, 1920), IVORY)
        d = ImageDraw.Draw(image)
        for i, (small, *lines) in enumerate(self.faces):
            x, y = 1080 * i, 84
            if small:
                d.text((x + 88, y - 16), small, font=font(100, 850, 125), fill=PRINT)
                y += 120
            for text, cap, space in lines:
                y += space
                y += fitted(d, x + 94, y, x + 986, text, cap, INK)
        self.texture = texture(image)
        self.slabs = slabs(n, cells(n, n), rough=0.75, spec=0.015)
        self.drop = Drop(1.2, 0.24)

    def __call__(self, f):
        i = np.arange(len(self.faces))
        fall = np.array([*(float(self.drop((f - push) / 30)) for push in self.falls), 0.0])
        y = self.p * sum(ease(f, push + 3, push + 19) for push in self.falls)
        return dict(
            slabs=self.slabs,
            xf=axes(np.c_[0 * i, i * self.p, 0 * i], 0.0, fall),
            tex=[self.texture],
            look={**LOOK, 'fog': (6.5, 13)},
            lights=[
                ((-4.4, y - 5.9, 1.6), (0, y, 1.05), 2.2, 2.2, '#FCFAF6', 360),
                ((5, y + 5, 4.5), (0, y + 0.8, 0.6), 3, 3, '#FFE6DA', 170),
            ],
            cam=eye((0, y - 2.72, 1.42), (0, y, 0.8), 41, 0.012, 2.6),
        )


SHOTS = dict(hook=Hook, front=Front, side=Side, curve=Curve, gap=Gap, proof=Proof, field=Field, names=Names)
