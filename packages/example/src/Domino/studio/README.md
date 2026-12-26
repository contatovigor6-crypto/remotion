# The studio

The pictures and the sound of the `Domino` composition are made by these scripts. Nothing in them is stock footage or a sample.

| File          | What it does                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------- |
| `slabs.cpp`   | A path tracer for rounded slabs on a floor, with area lights, motion blur and depth of field |
| `renderer.py` | Describes a scene to it, removes the noise with Open Image Denoise and develops the picture  |
| `dominoes.py` | How a row of slabs falls, and what is printed on them                                        |
| `shots.py`    | The eight shots: what stands where, the lights and the camera                                |
| `render.py`   | Renders shots into `public/domino`                                                           |
| `synth.py`    | Oscillators, noise, filters, room and dynamics                                               |
| `song.py`     | The music, the sound of the slabs and the mix with the narration (`voice.flac`)              |
| `times.py`    | Reads `../timing.ts`, so that the shots and the music follow the times of the composition    |

## Setup

```bash
pip install numpy scipy pillow opencv-python-headless soundfile
g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC -std=c++17 slabs.cpp -o libslabs.so
export OIDN_LIBRARY=/path/to/libOpenImageDenoise.so.2
```

[Open Image Denoise](https://www.openimagedenoise.org) is also part of the `bpy` wheel on PyPI, in `bpy/lib`.

## Rendering

```bash
python render.py hook front side curve gap field names
python song.py voice.flac ../../../public/domino/soundtrack.flac
```

A frame in 1080x1920 takes about 5 seconds on 4 cores. The frames are kept in `./frames`, so that a render which was stopped goes on where it was. Delete the folder of a shot after changing it.

The slabs of the shot `proof` carry pictures of the film itself, so it comes last. From `packages/example`:

```bash
i=0
for frame in 20 119 128 158 224 366 456 505 632 755 805 900 990; do
  i=$((i + 1))
  bunx remotion still Domino --frame=$frame --output=src/Domino/studio/pictures/$(printf %02d $i).png
done
```

Then run `python render.py proof`.
