"""The Python side of slabs.cpp: describes a scene, takes the picture, removes the noise, develops it."""

import ctypes as C
import math
import os
from pathlib import Path

import numpy as np

LIB = C.CDLL(str(Path(__file__).with_name('libslabs.so')))
POINTER = C.c_void_p
RGB = C.c_float * 3

# The same structures as in slabs.cpp
SLAB = np.dtype(
    [
        ('w', 'f4'),
        ('h', 'f4'),
        ('t', 'f4'),
        ('r', 'f4'),
        ('body', 'f4', 3),
        ('rough', 'f4'),
        ('front', 'f4', 4),
        ('back', 'f4', 4),
        ('tex', 'i4'),
        ('glow', 'f4'),
        ('spec', 'f4'),
        ('pad', 'f4'),
    ]
)
LIGHT = np.dtype([('c', 'f4', 3), ('u', 'f4', 3), ('v', 'f4', 3), ('L', 'f4', 3)])
DECAL = np.dtype([('c', 'f4', 2), ('a', 'f4', 2), ('b', 'f4', 2), ('opacity', 'f4'), ('tex', 'i4')])


class Texture(C.Structure):
    _fields_ = [('w', C.c_int), ('h', C.c_int), ('rgba', POINTER)]


class Scene(C.Structure):
    _fields_ = [
        *((name, C.c_int32) for name in ('slabs', 'slices', 'lights', 'textures', 'decals', 'pad')),
        *((name, POINTER) for name in ('xf', 'slab', 'light', 'tex', 'decal', 'cam')),
        ('floor', RGB),
        ('floorRough', C.c_float),
        ('floorSpec', C.c_float),
        *((name, RGB) for name in ('sky', 'skyTop', 'back')),
        *((name, C.c_float) for name in ('fogFrom', 'fogTo', 'bevel', 'bleed')),
    ]


LIB.render.argtypes = [C.POINTER(Scene), C.c_int, C.c_int, C.c_int, C.c_uint32, POINTER, POINTER, POINTER]
LIB.render.restype = None
LIB.develop.argtypes = [POINTER, C.c_int, C.c_float, C.c_uint32, POINTER]
LIB.develop.restype = None


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def color(value):
    """A hex colour, or three numbers that are linear light already"""
    if not isinstance(value, str):
        return np.array(value, 'f4')
    return linear(np.array([int(value[i : i + 2], 16) / 255 for i in (1, 3, 5)])).astype('f4')


def texture(image):
    pixels = np.asarray(image.convert('RGBA')).astype('f4') / 255
    pixels[..., :3] = linear(pixels[..., :3])
    return np.ascontiguousarray(pixels)


def axes(pivot, heading, fall):
    """Where slabs stand (n * 3), the direction in which they fall (radians, 0 is +y) and how far they have
    fallen (radians) -> the n * 12 numbers that the renderer wants: the pivot and the three axes"""
    pivot = np.asarray(pivot, 'f4')
    n = len(pivot)
    heading, fall = np.broadcast_to(heading, n), np.broadcast_to(fall, n)
    ahead = np.stack([-np.sin(heading), np.cos(heading), np.zeros(n)], 1)
    right = np.stack([np.cos(heading), np.sin(heading), np.zeros(n)], 1)
    up = np.array([0, 0, 1.0])
    z = ahead * np.sin(fall)[:, None] + up * np.cos(fall)[:, None]
    y = ahead * np.cos(fall)[:, None] - up * np.sin(fall)[:, None]
    return np.concatenate([pivot, right, y, z], 1).astype('f4')


def eye(position, target, fov, aperture, focus, roll=0.0):
    p, t = np.asarray(position, float), np.asarray(target, float)
    f = t - p
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 0, 1.0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    a = math.radians(roll)
    r, u = r * math.cos(a) + u * math.sin(a), u * math.cos(a) - r * math.sin(a)
    lens = [math.tan(math.radians(fov) / 2), aperture, focus, 0]
    return np.concatenate([p, r, u, f, lens]).astype('f4')


def light(center, target, width, height, tint, power):
    """A rectangle that shines at a target. `power` stays the brightness when the size changes."""
    c, t = np.asarray(center, float), np.asarray(target, float)
    f = t - c
    f /= np.linalg.norm(f)
    u = np.cross(f, [0, 0, 1.0]) if abs(f[2]) < 0.99 else np.array([1.0, 0, 0])
    u /= np.linalg.norm(u)
    v = np.cross(u, f)
    return np.array([(c, u * width / 2, v * height / 2, color(tint) * power / (width * height))], LIGHT)


class Denoiser:
    """Open Image Denoise, called through its C interface"""

    def __init__(self, w, h):
        lib = self.lib = C.CDLL(os.environ.get('OIDN_LIBRARY', 'libOpenImageDenoise.so.2'))
        lib.oidnNewDevice.restype = lib.oidnNewFilter.restype = POINTER
        lib.oidnNewFilter.argtypes = [POINTER, C.c_char_p]
        lib.oidnCommitDevice.argtypes = lib.oidnCommitFilter.argtypes = lib.oidnExecuteFilter.argtypes = [
            POINTER
        ]
        lib.oidnSetSharedFilterImage.argtypes = [POINTER, C.c_char_p, POINTER, C.c_int] + [C.c_size_t] * 5
        lib.oidnSetFilterBool.argtypes = [POINTER, C.c_char_p, C.c_bool]
        lib.oidnSetFilterInt.argtypes = [POINTER, C.c_char_p, C.c_int]
        lib.oidnGetDeviceError.argtypes = [POINTER, C.POINTER(C.c_char_p)]
        lib.oidnGetDeviceError.restype = C.c_int
        self.device = lib.oidnNewDevice(1)
        lib.oidnCommitDevice(self.device)
        self.filter = lib.oidnNewFilter(self.device, b'RT')
        self.color, self.albedo, self.normal, self.output = (np.zeros((h, w, 3), 'f4') for _ in range(4))
        for name in ('color', 'albedo', 'normal', 'output'):
            image = getattr(self, name).ctypes.data
            lib.oidnSetSharedFilterImage(self.filter, name.encode(), image, 3, w, h, 0, 0, 0)
        lib.oidnSetFilterBool(self.filter, b'hdr', True)
        lib.oidnSetFilterInt(self.filter, b'quality', 6)
        lib.oidnCommitFilter(self.filter)
        self.check()

    def check(self):
        message = C.c_char_p()
        if self.lib.oidnGetDeviceError(self.device, C.byref(message)):
            raise RuntimeError(message.value)

    def __call__(self):
        self.lib.oidnExecuteFilter(self.filter)
        self.check()
        return self.output


class Studio:
    def __init__(self, w, h, spp, slices=16):
        """spp: samples per pixel, slices: moments within one exposure"""
        self.w, self.h, self.spp, self.slices = w, h, spp, slices
        self.denoise = Denoiser(w, h)

    def shoot(self, seed, slabs, xf, cam, lights, tex, look, decals=None):
        """xf and cam are functions of the moment (0 to 1) within the exposure. -> the picture in linear light"""
        moments = (np.arange(self.slices) + 0.5) / self.slices
        places = np.ascontiguousarray(np.stack([xf(t) for t in moments]).astype('f4'))
        cameras = np.ascontiguousarray(np.stack([cam(t) for t in moments]).astype('f4'))
        textures = (Texture * len(tex))(*[Texture(t.shape[1], t.shape[0], t.ctypes.data) for t in tex])
        lamps = np.concatenate([light(*lamp) for lamp in lights])
        scene = Scene(
            slabs=len(slabs),
            slices=self.slices,
            lights=len(lamps),
            textures=len(tex),
            decals=0 if decals is None else len(decals),
            xf=places.ctypes.data,
            slab=slabs.ctypes.data,
            light=lamps.ctypes.data,
            tex=C.addressof(textures),
            decal=None if decals is None else decals.ctypes.data,
            cam=cameras.ctypes.data,
            floorRough=look['floorRough'],
            floorSpec=look['floorSpec'],
            fogFrom=look['fog'][0],
            fogTo=look['fog'][1],
            bevel=look['bevel'],
            bleed=look['bleed'],
        )
        for name in ('floor', 'sky', 'skyTop', 'back'):
            setattr(scene, name, RGB(*[float(v) for v in color(look[name]) * look.get(name + 'Gain', 1)]))
        d = self.denoise
        images = (d.color.ctypes.data, d.albedo.ctypes.data, d.normal.ctypes.data)
        LIB.render(C.byref(scene), self.w, self.h, self.spp, seed, *images)
        return self.denoise().copy()


def develop(image, seed):
    """Linear light -> a picture for the screen"""
    image = np.ascontiguousarray(image, 'f4')
    out = np.empty(image.shape, 'u1')
    LIB.develop(image.ctypes.data, image.shape[0] * image.shape[1], 1.0, seed, out.ctypes.data)
    return out
