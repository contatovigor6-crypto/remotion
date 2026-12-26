"""python render.py shot ... : renders shots of the film into ../../../public/domino. See README.md.

The frames are kept in ./frames, so a render that was stopped goes on where it was."""

import pickle
import subprocess
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from renderer import Studio, develop
from shots import SHOTS
from times import FPS, LENGTHS, arguments

HERE = Path(__file__).parent
W, H, SAMPLES = 1080, 1920, 16


def build(name):
    if name == 'proof':
        return SHOTS[name]([Image.open(path) for path in sorted((HERE / 'pictures').glob('*.png'))])
    return SHOTS[name](**arguments(name))


def take(studio, shot, f, seed, **state):
    """One exposure. The shutter is open for half of the time that a frame lasts."""
    moments = {}

    def at(moment):
        if moment not in moments:
            moments[moment] = shot(f + (moment - 0.5) * 0.5, **state)
        return moments[moment]

    scene = shot(f, **state)
    scene.update(xf=lambda moment: at(moment)['xf'], cam=lambda moment: at(moment)['cam'])
    return studio.shoot(seed, **scene)


def frames(name, which):
    """-> the number and the picture of every frame asked for"""
    shot = build(name)
    studio = Studio(W, H, SAMPLES)
    states = held = before = None
    for f in which:
        if name == 'gap' and shot.still <= f < shot.rewind:
            # Nothing moves here. The frame is mixed from four pictures, which are taken once, and larger.
            if states is None:
                w, h = round(W * 1.12 / 2) * 2, round(H * 1.12 / 2) * 2
                large = Studio(w, h, 32, slices=1)
                states = [take(large, shot, shot.still, i + 2, state=i) for i in range(4)]
            mixed = sum(np.float32(part) * state for part, state in zip(shot.mix(f), states) if part > 0)
            k = w / W / shot.scale(f)
            crop = np.float32([[k, 0, (w - W * k + k - 1) / 2], [0, k, (h - H * k + k - 1) / 2]])
            flags = cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP
            image = cv2.warpAffine(mixed, crop, (W, H), flags=flags, borderMode=cv2.BORDER_REPLICATE)
        elif name == 'names' and f >= shot.rest:
            if held is None:
                held = take(Studio(W, H, 48, slices=1), shot, shot.rest + 1, 2)
            image = held
        else:
            scenes = [shot(f + moment) for moment in (-0.25, 0.25)]
            now = pickle.dumps([{k: v for k, v in s.items() if k not in ('slabs', 'tex')} for s in scenes])
            # where nothing moves, the picture before is the right one
            if now != before:
                image, before = take(studio, shot, f, f + 2), now
        yield f, develop(image, f + 1)


def encode(name, folder):
    # fmt: off
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', folder / '%04d.png',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-g', '15', '-bf', '2',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        '-movflags', '+faststart', HERE.parents[2] / f'public/domino/{name}.mp4',
    ], check=True)  # fmt: on


if __name__ == '__main__':
    for name in sys.argv[1:] or SHOTS:
        folder = HERE / 'frames' / name
        folder.mkdir(parents=True, exist_ok=True)
        start = time.time()
        missing = [f for f in range(LENGTHS[name]) if not (folder / f'{f:04d}.png').exists()]
        for f, image in frames(name, missing):
            Image.fromarray(image).save(folder / 'part', 'PNG', compress_level=1)
            (folder / 'part').rename(folder / f'{f:04d}.png')
        encode(name, folder)
        print(name, len(missing), 'frames in', round(time.time() - start), 's', flush=True)
