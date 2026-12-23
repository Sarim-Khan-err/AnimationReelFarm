#!/usr/bin/env python3
"""Gives any clip the screen of a PlayStation 1: few pixels, 15-bit colour, the dither of the real chip. For clips from an AI model
or from Blender. Needs numpy and ffmpeg.

    python3 ps1_clip.py clip.mp4 --out finished.mp4 [--grid 360x640] [--fps 15] [--no-dither] [--saturation 1.1]

It crops to 9:16, makes the picture small (every new pixel is the average of the old ones), adds the chip's 4 x 4 table to the
0 to 255 values, cuts each colour to 5 bits, and makes it large again without smoothing. The sound stays.
Grids that fit 1080 x 1920 a whole number of times: 360x640 (3 times), 270x480 (4), 216x384 (5), 180x320 (6).
"""
import argparse
import subprocess

import numpy as np

# The table of the PS1 graphics chip (psx-spx, "24bit RGB to 15bit RGB dithering")
TABLE = np.array([[-4, 0, -3, 1], [2, -2, 3, -1], [-3, 1, -4, 0], [3, -1, 2, -2]], np.int16)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('clip')
    a.add_argument('--out', required=True)
    a.add_argument('--grid', default='360x640')
    a.add_argument('--fps', type=int, default=30, choices=[10, 15, 30], help='pictures a second before they are repeated to 30')
    a.add_argument('--saturation', type=float, default=1.0)
    a.add_argument('--no-dither', action='store_true')
    o = a.parse_args()
    w, h = map(int, o.grid.split('x'))
    if 1080 % w or 1920 % h or 1080 // w != 1920 // h:
        raise SystemExit(f'{o.grid} does not fit 1080 x 1920 a whole number of times')
    look = f'fps={o.fps},scale={w}:{h}:force_original_aspect_ratio=increase:flags=area,crop={w}:{h},eq=saturation={o.saturation}'
    read = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', o.clip, '-vf', look, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    write = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(o.fps), '-i', '-', '-i', o.clip, '-map', '0:v', '-map', '1:a?', '-shortest',
                              '-vf', 'scale=1080:1920:flags=neighbor,fps=30', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', o.out], stdin=subprocess.PIPE)
    add = np.zeros((h, w, 1), np.int16) if o.no_dither else np.tile(TABLE, (h // 4 + 1, w // 4 + 1))[:h, :w, None]
    n = 0
    while len(raw := read.stdout.read(w * h * 3)) == w * h * 3:
        p = np.clip(np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(np.int16) + add, 0, 255) >> 3
        write.stdin.write(((p << 3) | (p >> 2)).astype(np.uint8).tobytes())
        n += 1
    write.stdin.close()
    if write.wait() or not n:
        raise SystemExit('ffmpeg could not make the video')
    print(f'{o.out}: {n} pictures of {w} x {h}')


if __name__ == '__main__':
    main()
