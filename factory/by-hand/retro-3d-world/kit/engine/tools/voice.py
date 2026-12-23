#!/usr/bin/env python3
"""A free voice on your own computer: Kokoro-82M (Apache 2.0) through kokoro-onnx (MIT). No account, no key.

    pip install kokoro-onnx soundfile
    python3 voice.py --lines lines.json --out-dir voice --speaker am_fenrir

lines.json: [{"t": 3.6, "text": "Coffee.", "max": 3.0}]. It writes voice/voice.json: [{"t", "file", "seconds"}].
A line that is longer than `max` is read faster, up to 1.25 times. If it still doesn't fit, it says so: use fewer words.
The first run downloads the model (about 115 MB) into ~/.cache/kokoro-onnx, or into the folder in KOKORO_DIR.
"""
import argparse
import json
import os
import urllib.request

BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
FILES = ('kokoro-v1.0.int8.onnx', 'voices-v1.0.bin')


def model():
    home = os.environ.get('KOKORO_DIR') or os.path.join(os.path.expanduser('~'), '.cache', 'kokoro-onnx')
    os.makedirs(home, exist_ok=True)
    for name in FILES:
        path = os.path.join(home, name)
        if not os.path.exists(path):
            print('downloading', name)
            urllib.request.urlretrieve(BASE + name, path + '.part')
            os.replace(path + '.part', path)
    from kokoro_onnx import Kokoro
    return Kokoro(*(os.path.join(home, f) for f in FILES))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--lines', required=True)
    a.add_argument('--out-dir', required=True)
    a.add_argument('--speaker', default='am_fenrir')
    a.add_argument('--speed', type=float, default=1.0)
    o = a.parse_args()
    import soundfile
    voice = model()
    os.makedirs(o.out_dir, exist_ok=True)
    out = []
    for i, line in enumerate(json.load(open(o.lines, encoding='utf-8'))):
        speed = o.speed
        for _ in range(4):
            wave, rate = voice.create(line['text'], voice=o.speaker, speed=speed, lang='en-us')
            sec = len(wave) / rate
            if sec <= line.get('max', 1e9) or speed >= o.speed * 1.25:
                break
            speed = min(o.speed * 1.25, speed * sec / line['max'] * 1.02)
        if sec > line.get('max', 1e9):
            print(f'too long by {sec - line["max"]:.2f} s: {line["text"]}')
        path = os.path.abspath(os.path.join(o.out_dir, f'{i:02d}.wav'))
        soundfile.write(path, wave, rate)
        out.append({'t': line['t'], 'file': path, 'seconds': round(sec, 3)})
    json.dump(out, open(os.path.join(o.out_dir, 'voice.json'), 'w'), indent=1)
    print(f'{len(out)} lines, {sum(v["seconds"] for v in out):.1f} s of speech')


if __name__ == '__main__':
    main()
