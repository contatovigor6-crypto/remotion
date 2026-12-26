"""A small sound toolbox: oscillators, noise, filters, struck things, room and dynamics. 48 kHz, no samples."""

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, istft, lfilter, sosfilt, stft

SR = 48000
rng = np.random.default_rng(2027)
waves = {}


def clock(d):
    return np.arange(int(round(d * SR))) / SR


def noise(d):
    return rng.standard_normal(int(round(d * SR)))


def note(name):
    """'A4' -> 440"""
    return 440 * 2 ** (
        ({'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[name[0]] + 12 * int(name[1]) - 57) / 12
    )


# --- how loud it is over time


def fade(d, attack, release):
    t = clock(d)
    return np.clip(np.minimum(1, t / attack) * np.minimum(1, (d - t) / release), 0, 1)


def decay(d, tau, attack=0.0015):
    t = clock(d)
    return np.minimum(1, t / attack) * np.exp(-t / tau)


# --- filters


def band(x, low, high, order=2):
    return sosfilt(butter(order, [low, high], 'band', fs=SR, output='sos'), x)


def lowpass(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)


def highpass(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)


def sweep(x, cut, kind, q):
    """A filter that moves. cut: its frequency over time. kind: 'low' or 'band'."""
    f, moments, z = stft(x, SR, nperseg=1024, noverlap=768)
    ratio = f[:, None] / np.maximum(np.interp(moments, np.linspace(0, len(x) / SR, len(cut)), cut)[None], 20)
    octaves = np.log2(np.maximum(ratio, 1e-3))
    if kind == 'low':
        gain = 1 / np.sqrt(1 + ratio**8) * (1 + (q - 1) * np.exp(-((octaves / 0.25) ** 2)))
    else:
        gain = np.exp(-((octaves / q) ** 2))
    y = istft(z * gain, SR, nperseg=1024, noverlap=768)[1]
    return np.pad(y, (0, max(0, len(x) - len(y))))[: len(x)]


# --- sounds


def saw(f, d, vibrato=0.0):
    key = round(f, 2)
    if key not in waves:
        k = np.arange(1, max(1, int(17000 / f)) + 1)
        spectrum = np.zeros(4097, complex)
        spectrum[1 : len(k) + 1] = -1j * (1 / k)[:4096]
        wave = np.fft.irfft(spectrum, 8192) * 4096
        waves[key] = np.append(wave, wave[0]) / np.max(np.abs(wave))
    t = clock(d)
    pitch = f * (1 + vibrato * np.sin(2 * np.pi * 5.3 * t) * np.minimum(1, t / 0.25))
    return np.interp((np.cumsum(pitch) / SR + rng.random()) % 1 * 8192, np.arange(8193), waves[key])


def struck(f, d, parts):
    """The ring of something hard. parts: frequency ratio, loudness and time constant of every mode."""
    t = clock(d)
    y = np.zeros(len(t))
    for ratio, loudness, tau in parts:
        if f * ratio < 18000:
            y += loudness * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / tau)
    return y * np.minimum(1, t / 0.0008)


def kick():
    d = 0.32
    f = 48 + 87 * np.exp(-clock(d) / 0.026)
    tick = highpass(noise(d), 2500) * decay(d, 0.0025)
    return np.tanh(1.7 * (np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(d, 0.13) + 0.07 * tick))


def clap():
    y = np.zeros(int(0.25 * SR))
    hiss = band(noise(0.25), 850, 5200)
    for start, tau, loudness in (
        (0, 0.006, 0.6),
        (0.009, 0.006, 0.6),
        (0.019, 0.006, 0.6),
        (0.027, 0.075, 1),
    ):
        i = int(start * SR)
        y[i:] += hiss[i:] * np.exp(-np.arange(len(y) - i) / SR / tau) * loudness
    return y


def hat(d, tau, low):
    return highpass(noise(d), low, 4) * decay(d, tau, 0.0005)


def crash(d, tau):
    return (highpass(noise(d), 4200, 3) * 0.8 + band(noise(d), 2500, 6000) * 0.35) * decay(d, tau, 0.002)


def whoosh(d, start, top, end, width, peak):
    """Air that moves past, loudest at `peak` (0 to 1)"""
    t = np.linspace(0, 1, 256)
    loudness = np.interp(clock(d) / d, [0, peak, 1], [0, 1, 0]) ** 1.7
    y = sweep(noise(d), np.interp(t, [0, peak, 1], [start, top, end]), 'band', width) * loudness
    return y / np.abs(y).max()


def click(f, d, tau):
    pitch = f * (1 + 0.5 * np.exp(-clock(d) / 0.004))
    snap = band(noise(d), 2500, 9000) * decay(d, 0.0018, 0.0003)
    return np.sin(2 * np.pi * np.cumsum(pitch) / SR) * decay(d, tau, 0.0004) + 0.25 * snap


# --- mixing


class Bus:
    """A stereo track"""

    def __init__(self, d):
        self.x = np.zeros((int(d * SR) + SR * 4, 2))

    def put(self, y, at, gain, pan=0.0):
        i = int(round(at * SR))
        if i < 0:
            y, i = y[-i:], 0
        n = min(len(y), len(self.x) - i)
        angle = (pan + 1) * np.pi / 4
        self.x[i : i + n] += gain * (np.stack([y * np.cos(angle), y * np.sin(angle)], 1) * 1.414)[:n]


def room(x, d, low, high, delay):
    """Adds the echo of a room"""
    n = int(d * SR)
    tail = np.stack([band(rng.standard_normal(n), low, high, 1) for _ in range(2)], 1)
    tail = np.concatenate([np.zeros((int(delay * SR), 2)), tail * np.exp(-6.9 * np.arange(n) / n)[:, None]])
    tail /= np.sqrt((tail**2).sum(0))
    return np.stack([fftconvolve(x[:, c], tail[:, c])[: len(x)] for c in range(2)], 1)


def rotate(x, f, q, stages):
    """Shifts the phase and nothing else. A low voice sounds the same after it, but its peaks are much lower."""
    turn = 2 * np.pi * f / SR
    alpha = np.sin(turn) / (2 * q)
    b = np.array([1 - alpha, -2 * np.cos(turn), 1 + alpha]) / (1 + alpha)
    for _ in range(stages):
        x = lfilter(b, b[::-1], x)
    return x


def follow(x, attack, release):
    """How loud a mono track is, moment by moment"""
    level = np.sqrt(np.mean(x[: len(x) // 48 * 48].reshape(-1, 48) ** 2, axis=1))
    up, down = np.exp(-1 / (attack * 1000)), np.exp(-1 / (release * 1000))
    y, now = np.zeros(len(level)), 0
    for i, value in enumerate(level):
        k = up if value > now else down
        now = k * now + (1 - k) * value
        y[i] = now
    return np.interp(np.arange(len(x)) / 48, np.arange(len(y)), y)


def limit(x, ceiling):
    ahead = int(0.004 * SR)
    peaks = maximum_filter1d(np.abs(x).max(1), 2 * ahead + 1)
    wanted = np.minimum(1, ceiling / np.maximum(peaks, 1e-9))
    steps = wanted[: len(wanted) // 48 * 48].reshape(-1, 48).min(1)
    y, now, k = np.ones(len(steps)), 1, np.exp(-1 / 80)
    for i, value in enumerate(steps):
        now = value if value < now else min(value, 1 - (1 - now) * k)
        y[i] = now
    gain = np.interp(np.arange(len(x)) / 48, np.arange(len(y)), y)
    return x * np.minimum(uniform_filter1d(gain, ahead), wanted)[:, None]
