"""python song.py voice.flac soundtrack.flac : the music, the falling slabs and the mix with the narration.

The slabs play the tune: every contact in the picture is a note, and when the row stops, so does the music."""

import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, resample_poly, sosfiltfilt

from synth import (
    SR,
    Bus,
    band,
    clap,
    click,
    clock,
    crash,
    decay,
    fade,
    follow,
    hat,
    highpass,
    kick,
    limit,
    lowpass,
    noise,
    note,
    rng,
    room,
    rotate,
    saw,
    struck,
    sweep,
    whoosh,
)
from times import BEAT, CUES, DURATION, FPS, REQUEST, SHOTS

LENGTH = int(DURATION / FPS * SR)
LANDS = 12.6  # frames from the push of a big slab to its fall on the floor
drums, bass, chords, slabs, effects, echo, bed = (Bus(DURATION / FPS) for _ in range(7))

# Root and chord
AM = 'A1', ('A3', 'C4', 'E4', 'G4')
FM = 'F1', ('A3', 'C4', 'E4', 'F4')
CM = 'C2', ('G3', 'C4', 'E4', 'B4')
GM = 'G1', ('G3', 'B3', 'D4', 'A4')
DM = 'D2', ('A3', 'C4', 'D4', 'F4')
EM = 'E1', ('G3', 'B3', 'D4', 'E4')


def seconds(frames):
    return frames / FPS


# --- the instruments. All times are frames of the film.

clacks = {}


def clack(name, loudness=1.0, size=1.0):
    """One slab hits another: hard, dry, tuned"""
    if (name, size) not in clacks:
        d, f = 0.32, note(name) / size
        modes = (1, 1, 0.055 * size), (2.71, 0.55, 0.022), (4.95, 0.34, 0.011), (7.6, 0.2, 0.006)
        ring = struck(f, d, modes)
        bright = band(noise(d), 1500 / size, 7000) * decay(d, 0.0035, 0.0002) * 1.5
        dull = band(noise(d), 350 / size, 1100 / size) * decay(d, 0.013 * size, 0.0006) * 1.1
        clacks[name, size] = ring * 0.62 + (bright + dull) * 0.55
    return clacks[name, size] * loudness


def thud(loudness=1.0, start=92, end=41):
    d = 0.7
    f = end + (start - end) * np.exp(-clock(d) / 0.035)
    body = np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(d, 0.16, 0.001))
    knock = 0.5 * band(noise(d), 250, 1600) * decay(d, 0.018, 0.0005)
    return loudness * (body + knock + 0.25 * band(noise(d), 2000, 7000) * decay(d, 0.005, 0.0003))


def hit(at, name, gain, pan=0.0, size=1.0, wet=0.35):
    y = clack(name, rng.uniform(0.85, 1.1), size)
    slabs.put(y, seconds(at), gain, pan)
    echo.put(y, seconds(at), gain * wet, pan)


KICK = kick()
CLAP = clap()


def chord(names, d, detune, vibrato=0.0):
    voices = [saw(note(name) * 2 ** (cents / 1200), d, vibrato) for name in names for cents in detune]
    return sum(voices) / len(names)


def stab(names, at, d, gain=0.10, bright=2600, wet=0.4):
    y = chord(names, d, (-6, 5))
    cut = (220 + bright * np.exp(-clock(d) / 0.13))[::256]
    y = sweep(y, cut, 'low', 1.3) * fade(d, 0.003, 0.05)
    chords.put(y, seconds(at), gain)
    echo.put(y, seconds(at), gain * wet)


def low(name, at, d, gain=0.26):
    x = 2 * np.pi * note(name) * clock(d)
    y = np.tanh(1.5 * (np.sin(x) + 0.28 * np.sin(2 * x) + 0.1 * np.sin(3 * x))) * fade(d, 0.004, 0.03)
    bass.put(y, seconds(at), gain)


def groove(start, end, progression, busy=True):
    """start and end in beats, a chord for every two of them"""
    for k in range(start, end):
        root, names = progression[(k - start) // 2 % len(progression)]
        at, is_second = k * BEAT, (k - start) % 2 == 1
        drums.put(KICK, seconds(at), 0.50)
        drums.put(hat(0.12, 0.032, 7800), seconds(at + 7.5), 0.11, 0.15)
        drums.put(hat(0.05, 0.010, 9000), seconds(at + 3.75), 0.04, -0.3)
        drums.put(hat(0.05, 0.010, 9000), seconds(at + 11.25), 0.05, -0.2)
        if is_second:
            drums.put(CLAP, seconds(at), 0.13, 0.05)
            echo.put(CLAP, seconds(at), 0.05)
        low(root, at + 7.5, 0.20)
        low(root, at + 11.25, 0.11, 0.2)
        if is_second:
            stab(names, at + 7.5, 0.24, 0.08)
        else:
            low(root, at + 3.75, 0.11, 0.18)
            stab(names, at, 0.32)
            stab(names, at + 11.25, 0.2, 0.07)
        if busy:
            higher = [name[0] + str(int(name[1]) + 1) for name in names]
            for q in range(4):
                hit(at + q * 3.75, higher[(4 * (k - start) + q * 3) % 4], 0.055, 0.35 * (-1) ** q)


# --- 1. The row runs: the slabs are the tune, with a pulse underneath

front, side, curve, gap = (SHOTS[name] for name in ('front', 'side', 'curve', 'gap'))
first = 'A4', 'E5', 'C5', 'G5', 'B4', 'E5', 'C5', 'A5'
then = 'A4', 'F5', 'C5', 'E5', 'G4', 'E5', 'C5', 'D5'
for q in range(side // BEAT * 4):
    at = q * 3.75
    hit(at, (first if at < front else then)[q % 8], 0.17 if q % 4 == 0 else 0.12, 0.4 * (-1) ** q)
for at in range(0, side, BEAT):
    drums.put(KICK, seconds(at), 0.42 if at % (2 * BEAT) == 0 else 0.30)
    drums.put(hat(0.05, 0.012, 8500), seconds(at + 7.5), 0.07, 0.2)
    root = 'A1' if at < front else 'F1'
    low(root, at, 0.2, 0.24)
    low(root, at + 7.5, 0.12, 0.17)
stab(AM[1], 0, 0.5)
stab(FM[1], front, 0.5)
for q, name in enumerate(('E4', 'A4')):
    hit(side + q * 7.5, name, 0.30, 0, 1.5)
    drums.put(thud(0.7), seconds(side + q * 7.5), 0.30)
run = 'E4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'G6', 'A6', 'B6'
for q, name in enumerate(run):
    hit(curve + q * 1.875, name, 0.10 + 0.004 * q, -0.6 + 1.2 * q / 16)
effects.put(whoosh(seconds(gap - curve) + 0.1, 400, 5200, 400, 0.9, 0.95), seconds(curve), 0.05)
drums.put(KICK, seconds(curve), 0.42)
stab(GM[1], curve, 0.5)

# --- 2. It stops

for q in range(int((CUES['last'] - gap) // 7.5) + 1):
    at = CUES['last'] - q * 7.5
    hit(at, ('A4', 'C5', 'E5', 'G5')[q % 4], 0.24, -0.15, 1.25)
    if q % 2 == 0:
        drums.put(KICK, seconds(at), 0.30)
floor = seconds(CUES['floor'])
y = thud()
drums.put(y, floor, 0.75)
echo.put(y, floor, 0.30)
hit(CUES['floor'], 'A3', 0.30, -0.1, 2.2, 0.9)

# the picture is swiped away
y = whoosh(seconds(12), 500, 5200, 900, 0.8, 0.55)
effects.put(y, seconds(CUES['swipe'] - 1), 0.20)
echo.put(y, seconds(CUES['swipe'] - 1), 0.05)
drums.put(thud(0.45, 120, 52), seconds(CUES['swipe'] + 7), 0.30)

# the lamp comes on
lamp = seconds(CUES['lamp'])
effects.put(clack('D4', 1, 1.6), lamp, 0.23)
drums.put(thud(0.6, 150, 60), lamp, 0.368)
echo.put(clack('D4', 1, 1.6), lamp, 0.184)

# With it a pulse begins, far away and dull, and comes closer until the gap is closed.
# Then there is only air for half a second, before the row runs again.
start, closes = -(-CUES['lamp'] // BEAT) * BEAT, CUES['close'] + 9
beats = -(-(closes - start) // BEAT)
for k in range(beats):
    x, at = k / (beats - 1), start + k * BEAT
    bed.put(lowpass(KICK, 140 + 500 * x * x), seconds(at), 0.34 + 0.12 * x)
    y = lowpass(clack('A2', 0.8, 1.6), 500 + 2500 * x * x)
    bed.put(y, seconds(at + 7.5), 0.07 + 0.07 * x, 0.12 * (-1) ** k)
    if x > 0.5:
        for q in range(2):
            bed.put(hat(0.05, 0.010, 8500), seconds(at + q * 7.5), 0.05 * x, 0.2 * (-1) ** q)
d = seconds(closes - start)
y = chord(('A2', 'E3', 'A3', 'C4'), d, (-9, -2, 7), 0.002)
t = clock(d) / d
end = np.clip((1 - t) * d / 0.03, 0, 1)
rising = sweep(y, (170 + 3200 * t**2.6)[::256], 'low', 1.4)
bed.put(rising * np.minimum(1, t / 0.12) * (0.35 + 0.65 * t**1.5) * end, seconds(start), 0.085)
echo.put(lowpass(y, 900) * t**2 * end, seconds(start), 0.03)
d = seconds(CUES['rewind'] - CUES['lamp'])
x = 2 * np.pi * 120 * clock(d)
effects.put((np.sin(x) + 0.5 * np.sin(2 * x) + 0.3 * np.sin(3 * x)) * fade(d, 0.02, 0.05), lamp, 0.006)

# --- 3. The request is typed, the slab stands up again, the gap closes

for i, letter in enumerate(REQUEST):
    if letter != ' ':
        y = click(1900 * rng.uniform(0.85, 1.15), 0.03, 0.004)
        at = CUES['type'] + (CUES['typed'] - CUES['type']) * i / len(REQUEST)
        effects.put(y, seconds(at), 0.055 * rng.uniform(0.75, 1.2), rng.uniform(-0.25, 0.25))
n = int(seconds(18) * SR)
backwards = np.append(thud(), 0)[::-1][-n:]
effects.put(whoosh(seconds(18), 500, 3800, 500, 0.9, 0.9), seconds(CUES['rewind']), 0.10)
drums.put(backwards, seconds(CUES['rewind'] + 18) - n / SR, 0.40)
for q, name in enumerate(('G5', 'E5', 'C5', 'A4')):
    hit(CUES['rewind'] + 4 + q * 3.75, name, 0.10, -0.2)
d = seconds(9)
grinding = band(noise(d), 500, 3200) * fade(d, 0.03, 0.02) * (0.6 + 0.4 * np.sin(2 * np.pi * 55 * clock(d)))
effects.put(grinding, seconds(CUES['close']), 0.07)
hit(closes, 'A4', 0.34, 0, 1.5)
drums.put(thud(0.8), seconds(closes), 0.45)
y = whoosh(seconds(CUES['go'] - CUES['close']), 300, 6000, 300, 1.0, 0.98)
effects.put(y, seconds(CUES['close']), 0.05)

# --- 4. Everything runs again

go, field, names = CUES['go'], SHOTS['field'], SHOTS['names']
y = crash(2.4, 0.7)
drums.put(y, seconds(go), 0.10)
echo.put(y, seconds(go), 0.05)
drums.put(thud(), seconds(go), 0.6)
groove(go // BEAT, field // BEAT, (AM, FM, CM, GM))

# --- 5. The offer: it holds its breath, then hundreds of slabs fall

rise, lines = CUES['rise'], [CUES[name] for name in ('como', 'editar', 'bom', 'video')]
d = seconds(lines[0] - field)
t = clock(d + 0.25)
y = lowpass(chord(('D3', 'A3', 'C4', 'F4'), d + 0.25, (-9, -2, 7), 0.002), 900)
y *= np.minimum(1, t / (d * 0.8 + 0.01)) * np.clip((d + 0.25 - t) / 0.25, 0, 1)
chords.put(y, seconds(field), 0.075)
echo.put(y, seconds(field), 0.045)
low('D2', field, 0.9, 0.2)
for q in range(int((lines[0] - field) // 7.5)):
    drums.put(hat(0.05, 0.010, 8500), seconds(field + q * 7.5), 0.03 + 0.05 * q / 12, 0.25 * (-1) ** q)
effects.put(whoosh(seconds(lines[0] - rise) + 0.02, 250, 7000, 250, 1.0, 0.985), seconds(rise), 0.11)
for at in np.linspace(lines[0] - 6, lines[-1] + 26, 420):
    name = ('A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7')[rng.integers(0, 7)]
    y = clack(name, rng.uniform(0.4, 1.0), 0.8)
    pan = rng.uniform(-0.8, 0.8)
    slabs.put(y, seconds(at + rng.uniform(-1.2, 1.2)), 0.024, pan)
    echo.put(y, seconds(at), 0.010, pan)
for (root, chord_names), at in zip((DM, FM, CM, GM), lines):
    stab(chord_names, at, 0.6, 0.13, 3400)
    low(root, at, 0.4)
    drums.put(KICK, seconds(at), 0.5)
    drums.put(thud(0.5), seconds(at), 0.3)
groove(-(-(lines[-1] + 8) // BEAT), names // BEAT, (GM, EM), busy=False)

# --- 6. For whom, and the call

last = DURATION - 4 * BEAT
groove(names // BEAT, CUES['toque'] // BEAT, (AM, FM, CM, GM))
for name in ('perfil', 'clientes', 'proxima', 'toque'):
    y, at = thud(), CUES[name] + LANDS
    drums.put(y, seconds(at), 0.55)
    echo.put(y, seconds(at), 0.12)
    hit(at, 'A3', 0.26, 0, 2.0)
groove(-(-CUES['toque'] // BEAT), last // BEAT, (FM, GM))
stab(('A3', 'C4', 'E4', 'B4'), last, 1.6, 0.16, 2400, 0.8)
low('A1', last, 1.4)
drums.put(KICK, seconds(last), 0.5)
drums.put(thud(0.9), seconds(last), 0.4)
for q, name in enumerate(('A4', 'C5', 'E5', 'G5', 'B5', 'E6')):
    hit(last + q * 7.5, name, 0.10 * 0.85**q, 0.4 * (-1) ** q)

# --- the mix

hall = room(echo.x, 1.7, 260, 7000, 0.018)
# the music stops dead when the slab hits the floor, only the echo of the fall remains
plays = np.ones(len(chords.x))
i, k = int(floor * SR), int(0.05 * SR)
plays[i - k : i] = np.linspace(1, 0, k)
plays[i : int(seconds(go) * SR)] = 0
music = (chords.x + bass.x) * plays[:, None] + drums.x + bed.x + hall * 0.30
rumble = butter(2, 28, 'high', fs=SR, output='sos')
music, tune = (sosfiltfilt(rumble, x[:LENGTH], axis=0) for x in (music, slabs.x))

voice, rate = sf.read(sys.argv[1])
assert rate == SR
voice = np.pad(voice, (0, max(0, LENGTH - len(voice))))[:LENGTH]
voice = highpass(voice, 75, 3)
# the last syllable of "corte" is no more than a breath, and it follows the slab that lands
voice *= 1 + 1.5 * np.exp(-(((clock(LENGTH / SR) - 16.61) / 0.075) ** 4))
# evens out the level, then softens the hiss of the s
voice *= np.minimum(1, (np.maximum(follow(voice, 0.006, 0.12), 1e-6) / 0.09) ** -0.35)
hiss = sosfiltfilt(butter(2, [5200, 9500], 'band', fs=SR, output='sos'), voice)
voice -= hiss * (1 - np.minimum(1, (np.maximum(follow(hiss, 0.002, 0.05), 1e-6) / 0.025) ** -0.5))
f = np.log2(np.maximum(np.fft.rfftfreq(LENGTH, 1 / SR), 10))
points = np.log2([10, 70, 110, 220, 400, 1500, 3500, 7000, 12000, 20000])
gain = np.interp(f, points, [-24, -3, 0, -1, -1.5, 0, 2.4, 1.8, 1.2, -2])
voice = np.fft.irfft(np.fft.rfft(voice) * 10 ** (gain / 20), LENGTH)
voice = rotate(voice, 500, 0.4, 5)
speaks = follow(voice, 0.02, 0.30)
voice = np.stack([voice, voice], 1)
voice += 0.04 * room(voice, 0.24, 300, 8000, 0.005)

# The music makes way for the voice, a moment before each word. The slabs less so: they are short.
ahead = int(0.09 * SR)
speaks = np.maximum(speaks, np.append(speaks[ahead:], np.zeros(ahead)))
quiet = 1 / (1 + (speaks / 0.012) ** 1.4)[:, None]
whole = music + tune
presence = sosfiltfilt(butter(2, [1200, 4800], 'band', fs=SR, output='sos'), music, axis=0)
music = (music - presence * 0.5 * (1 - quiet)) * (0.32 + 0.68 * quiet) + tune * (0.52 + 0.48 * quiet)
sounds = effects.x[:LENGTH] * (0.4 + 0.6 * quiet)


def loudness(x):
    """Integrated loudness in LUFS (ITU-R BS.1770)"""
    x = lfilter(
        [1.53512485958697, -2.69169618940638, 1.19839281085285],
        [1, -1.69065929318241, 0.73248077421585],
        x,
        axis=0,
    )
    x = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x, axis=0)
    energy = np.cumsum(np.concatenate([[0], (x**2).sum(1)]))
    window = int(0.4 * SR)
    blocks = (energy[window:] - energy[:-window])[:: SR // 10] / window
    blocks = blocks[blocks > 10**-6.93]
    return -0.691 + 10 * np.log10(blocks[blocks > blocks.mean() / 10].mean())


voice *= 10 ** ((-15.2 - loudness(voice)) / 20)
gain = 10 ** ((-17.5 - loudness(whole)) / 20)
mix = voice + music * gain + sounds * gain * 1.5
mix[:48] *= np.linspace(0, 1, 48)[:, None]
mix[-SR // 10 :] *= np.linspace(1, 0, SR // 10)[:, None]
gain = 10 ** ((-14 - loudness(mix)) / 20)
for _ in range(4):
    gain *= 10 ** ((-14 - loudness(limit(mix * gain, 0.87))) / 20)
mix = limit(mix * gain, 0.87)
sf.write(sys.argv[2], mix, SR, subtype='PCM_16')
peak = 20 * np.log10(np.abs(resample_poly(mix, 4, 1, axis=0)).max())
print(f'{loudness(mix):.2f} LUFS, true peak {peak:.2f} dBTP, {len(mix) / SR:.1f} s')
