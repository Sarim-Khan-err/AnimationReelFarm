#!/usr/bin/env python3
"""Puts any clip or picture on a real pixel grid with a small palette, 1080 x 1920. Needs numpy, Pillow and ffmpeg.

    python3 to_pixels.py clip.mp4 --out pixels.mp4 --palette kitchen --grid 270x480 --fps 15 --dither 0.4
    python3 to_pixels.py picture.png --out pixels.png --palette auto:24

--palette: kitchen, pico8, a .hex file (one colour a line, as you download it from a palette page), or auto:N (N colours from the clip itself).
--dither: 0 flat areas, 1 full 4 x 4 pattern. Use this for normal clips. For AI pictures that already look like pixel art, first run
proper-pixel-art (it finds the real grid), then this tool with --dither 0 for the palette and the size.
"""
import argparse
import os
import re
import subprocess

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16 - 0.5


def palette(name, sample):
    if name.startswith('auto:'):
        n = int(name[5:])
        q = Image.fromarray(sample).quantize(n, method=Image.Quantize.MAXCOVERAGE)
        return np.array(q.getpalette()[:n * 3], np.float32).reshape(-1, 3)
    if name in ('kitchen', 'pico8'):  # the same lists as in ../pixel/palettes.js
        js = open(os.path.join(HERE, '..', 'pixel', 'palettes.js'), encoding='utf-8').read()
        text = re.search(name.upper() + r' = \{\s*colours: \[(.*?)\]', js, re.S).group(1)
    else:
        text = open(name, encoding='utf-8').read()
    return np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in re.findall(r'\b([0-9a-fA-F]{6})\b', text)], np.float32)


def table(pal):  # the nearest palette colour for each of 32 x 32 x 32 colours. Green counts most, as in the eye
    v = np.arange(32) * 8 + 4
    c = np.stack(np.meshgrid(v, v, v, indexing='ij'), -1).reshape(-1, 1, 3).astype(np.float32)
    return (((c - pal[None]) ** 2) * (0.30, 0.59, 0.11)).sum(-1).argmin(1).astype(np.uint8)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('source')
    a.add_argument('--out', required=True)
    a.add_argument('--grid', default='270x480')
    a.add_argument('--palette', default='auto:24')
    a.add_argument('--fps', type=int, default=15, choices=[10, 15, 30])
    a.add_argument('--dither', type=float, default=0.4)
    o = a.parse_args()
    w, h = map(int, o.grid.split('x'))
    if 1080 % w or 1920 % h or 1080 // w != 1920 // h:
        raise SystemExit(f'{o.grid} does not fit 1080 x 1920 a whole number of times')
    still = o.source.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))
    fit = f'scale={w}:{h}:force_original_aspect_ratio=increase:flags=area,crop={w}:{h}'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', o.source, '-vf', fit if still else f'fps={o.fps},{fit}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], check=True, capture_output=True).stdout
    clip = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
    pal = palette(o.palette, clip[::max(1, len(clip) // 12)].reshape(-1, w, 3))
    near = table(pal)
    gap = 255 / len(pal) ** (1 / 3) * 0.6 * o.dither
    add = (np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * gap).astype(np.float32)
    done = []
    for f in clip:
        i = (np.clip(f + add, 0, 255).astype(np.uint16) >> 3)
        done.append(pal[near[(i[..., 0] << 10) | (i[..., 1] << 5) | i[..., 2]]].astype(np.uint8))
    if still:
        Image.fromarray(done[0]).resize((1080, 1920), Image.Resampling.NEAREST).save(o.out)
    else:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(o.fps), '-i', '-', '-i', o.source, '-map', '0:v', '-map', '1:a?', '-shortest',
                        '-vf', 'scale=1080:1920:flags=neighbor,fps=30', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', o.out], input=np.stack(done).tobytes(), check=True)
    print(f'{o.out}: {len(done)} pictures of {w} x {h} with {len(pal)} colours')


if __name__ == '__main__':
    main()
