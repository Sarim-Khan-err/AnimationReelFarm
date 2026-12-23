# Motion graphics: words, lines, apps

This kit turns one text file into a finished vertical video: 1080 by 1920, 30 frames a second, with a voice, captions, music and sounds. Your computer does everything. No account, no key, no cost.

It draws five kinds of motion:

| Style | What it makes | Example |
| --- | --- | --- |
| `glow-lines` | Glowing lines that draw themselves on a dark ground. Four looks: `emerald`, `night`, `gold`, `dots`. Also shows verses, see below | `examples/one-line-flower`, `examples/a-verse` |
| `app-demo` | Windows, code, counters, a large cursor, cards | `examples/storage-full` |
| `phone-3d` | A phone that turns in space and shows your screens | `examples/shopping-list` |
| `big-words` | Two or three huge words at a time | `examples/say-it-big` |
| `swiss-kinetic` | A poster that moves. You change its page by hand, there is no film.json | `engine/styles/swiss-kinetic` |

## Install

1. [Node](https://nodejs.org) 20 or newer.
2. [ffmpeg](https://ffmpeg.org/download.html). `ffmpeg -version` has to answer in your terminal.
3. Chrome, or once: `npx playwright-core install chromium`
4. In this folder:

```bash
cd engine && npm install && cd ..
```

The first film loads the voice once, about 90 MB.

## Make a film

```bash
node engine/make.mjs examples/one-line-flower --stills 2,9,15   # look at three moments first
node engine/make.mjs examples/one-line-flower                   # the film: examples/one-line-flower/out/video.mp4
```

Copy an example folder, change `film.json`, and run it again. `--draft` renders at half the size. `--no-voice` leaves the voice out.

With an agent: give it this folder and say "Read skills/motion-reel/SKILL.md and make a film about ...". The skill leads from the idea to the file.

## A verse of the Quran

```bash
node engine/verses/get.mjs 16:68 examples/a-verse
```

This takes the Arabic text of the Tanzil Project and a translation, compares the Arabic with a second source, and saves both. Nobody types a verse and no AI writes one. The film stops if a saved verse was changed afterwards. There is no music in a film with a verse. The rules are in [RECIPE.md](RECIPE.md#verses-of-the-quran).

## The poster style

```bash
cd engine && node core/render/render-video.mjs swiss-kinetic --aspect 9:16 --out poster.mp4
```

It has no sound. Its words are in `engine/styles/swiss-kinetic/demo/index.html`.

## What else exists

- **HyperFrames** (Apache 2.0) also makes videos from web pages and has ready blocks. It needs Node 22.19. Take it when you want a large catalogue. We did not test it.
- **Remotion** makes videos in React. Its licence is its own: free for individuals, non-profit organisations and companies with up to 3 employees. A larger company has to buy a company licence. Read [the licence](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) before you start.
- **GSAP**, used by many motion skills, costs nothing for most work, but it is not open source.

This kit uses none of the three.

## Licences

Our own files: use them as you like. `engine/core` and `swiss-kinetic`: MIT. Letters in `engine/fonts`: OFL, the texts lie beside them. Voice: Kokoro, Apache 2.0. `third_party`: MIT. Arabic text: Tanzil Project, CC BY 3.0, exact copies only, name tanzil.net.
