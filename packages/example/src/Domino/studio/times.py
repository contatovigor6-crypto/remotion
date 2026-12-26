"""The times of the film, read from ../timing.ts so that picture and sound cannot drift apart."""

import re
from pathlib import Path

TIMING = (Path(__file__).parent.parent / 'timing.ts').read_text()
FPS = 30
BEAT = 15


def table(name):
    block = TIMING[TIMING.index(f'const {name} ') :]
    return {key: int(value) for key, value in re.findall(r'(\w+): (\d+),', block[: block.index('as const')])}


# The first frame of every shot, and what happens when, in frames of the film
SHOTS = {name: beat * BEAT for name, beat in table('SHOTS').items()}
CUES = table('CUES')
DURATION = int(re.search(r'DURATION = (\d+) \* BEAT', TIMING).group(1)) * BEAT
REQUEST = re.search(r"REQUEST =\s*'([^']*)'", TIMING).group(1)
LENGTHS = {name: end - start for (name, start), end in zip(SHOTS.items(), [*SHOTS.values(), DURATION][1:])}


def arguments(shot):
    """What a shot needs to know, in frames counted from its own start"""

    def at(cue):
        return CUES[cue] - SHOTS[shot]

    if shot == 'gap':
        cues = {key: at(key) for key in ('last', 'lamp', 'rewind', 'close', 'go')}
        return {**cues, 'dark': at('swipe'), 'still': at('floor') + 16}
    if shot == 'field':
        return {
            'up': (at('rise'), at('como') - 2),
            'lines': [at(key) for key in ('como', 'editar', 'bom', 'video')],
        }
    if shot == 'names':
        return {'falls': [at(key) for key in ('perfil', 'clientes', 'proxima', 'toque')]}
    return {}
