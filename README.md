<p align="center"><img src="public/mark.svg" width="64" height="64" alt="AnimationReelFarm logo"></p>

<h1 align="center">AnimationReelFarm</h1>

<p align="center">Turn a script into an animated reel with captions and music, right in your browser.</p>

<p align="center">
  <a href="https://github.com/imagine-art/AnimationReelFarm/releases/latest/download/AnimationReelFarm-local.zip"><strong>Download for Windows, macOS or Linux</strong></a> · <a href="#run-it-on-your-computer">Setup</a> · <a href="https://github.com/imagine-art/AnimationReelFarm/releases/latest">Release notes</a>
</p>

<p align="center">
  <a href="https://github.com/imagine-art/AnimationReelFarm/releases/tag/v0.1.0"><img src="https://img.shields.io/badge/release-v0.1.0-7046db" alt="Release v0.1.0"></a>
  <a href="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/test.yml"><img src="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/test.yml/badge.svg?branch=main" alt="CI tests on main"></a>
  <a href="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/release.yml"><img src="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/release.yml/badge.svg?branch=main" alt="Windows, macOS and Linux release checks"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22.12%2B-377a41" alt="Node.js 22.12 or newer"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-2765ae" alt="Apache 2.0 license"></a>
</p>

<p align="center">
  <a href="docs/reels/clay.mp4"><img src="docs/demo.gif" width="760" alt="An octopus script becomes a Clay animation. The editor plays the reel and lets you change its pictures."></a>
</p>

<p align="center"><a href="docs/reels/clay.mp4">Watch with sound</a> · <a href="#six-looks">See all six looks</a> · <a href="#start-from-source">Run from source</a></p>

AnimationReelFarm is a free text-to-video editor for vertical videos, including Reels and YouTube Shorts. It picks pictures for each line, animates them and times the captions. You can swap a picture while the preview plays. All six looks work without an account or API key.

## Run it on your computer

1. Install [Node.js](https://nodejs.org/) 22.12 or newer.
2. [Download the desktop ZIP](https://github.com/imagine-art/AnimationReelFarm/releases/latest/download/AnimationReelFarm-local.zip) and extract the whole folder. On the [release page](https://github.com/imagine-art/AnimationReelFarm/releases/latest), the file is called `AnimationReelFarm-local.zip`.
3. Open the `AnimationReelFarm` folder and start the app.

| System  | How to start                                                 |
| ------- | ------------------------------------------------------------ |
| Windows | Double-click `Start Windows.cmd`.                            |
| macOS   | Double-click `Start Mac.command`.                            |
| Linux   | Open a terminal in the folder and run `sh "Start Linux.sh"`. |

Keep the terminal open while you edit. Press Ctrl+C to stop the app. If the launcher doesn't open your browser, run `node local/server.mjs` from the extracted folder.

The ZIP includes the app and its source code. The [release checks](https://github.com/imagine-art/AnimationReelFarm/actions/workflows/release.yml) extract it and start the app on Windows, macOS and Linux. You can edit the project in `source/`.

<details>
<summary>Check the download</summary>

Save [SHA256SUMS](https://github.com/imagine-art/AnimationReelFarm/releases/latest/download/SHA256SUMS) beside the ZIP from the same release. Run `sha256sum -c SHA256SUMS` on Linux or `shasum -a 256 -c SHA256SUMS` on macOS. In Windows PowerShell, run `Get-FileHash .\AnimationReelFarm-local.zip -Algorithm SHA256` and compare the hash with the one in `SHA256SUMS`.

</details>

## Make your first reel

Leave the script box empty and press **Make my reel**. You'll get a short explanation of why coffee wakes you up. Switch from Toy to Paper while it plays to see the same story in a different style.

For your own reel, paste a few sentences or choose **Help me write one**. Give each line something to draw. "A cat taps a mug" works better than "Something happened."

Pick a look and press **Make my reel**. Click a line to jump to it. If a picture doesn't fit, click it and search for a better one. You can turn off the closing credit before you press **Save video**.

## Six looks

These are smaller MP4 copies of reels we made with the desktop voices. [Get the exact scripts and fact sources](docs/reels/README.md) to make your own versions.

| Look     | Reel                                                              | Voice  |
| -------- | ----------------------------------------------------------------- | ------ |
| Toy      | [Why does coffee wake you up?](docs/reels/toy.mp4)                | Bella  |
| Clay     | [An octopus has three hearts](docs/reels/clay.mp4)                | Fenrir |
| Paper    | [Why do paper cuts hurt so much?](docs/reels/paper.mp4)           | Bella  |
| Cartoon  | [Why do cats knock things off tables?](docs/reels/cartoon.mp4)    | Emma   |
| Stickman | [Why does thunder come after lightning?](docs/reels/stickman.mp4) | Fenrir |
| Pixel    | [What if the moon vanished tonight?](docs/reels/pixel.mp4)        | Emma   |

## Your audio and video

Both versions work with music or your own recording. Choose **Use my own audio** for an MP3, WAV or M4A up to 50 MB and three minutes long. The editor estimates caption timing from pauses and word lengths. Read the script as written and pause briefly between sentences.

Reels run up to three minutes at 1080 × 1920 and 30 frames per second. The editor tries MP4 first, then WebM. If you can't save either format, try desktop Chrome. We verified MP4 export in Chrome on Linux.

Toy and Clay need WebGL 2. Try Paper if your device struggles with 3D. See [the speed tests](docs/speed.md) for timings on a laptop.

## What stays on your device?

The web version keeps your script, recording and video on your device. It has no account fields or analytics. The desktop version can also run offline with music or your recording.

**A remix link contains your script.** Anyone with it can read the words, see your picture choices and change the reel. A `localhost` link only works on your computer while the app is running. The link leaves out audio, so send the saved video if you want someone else to hear your narration.

### Extras in the desktop version

| When you choose                                   | What happens                                                                                                                                                |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bella, Fenrir or Emma                             | Your computer reads the English script. It first downloads code from jsDelivr and a model from Hugging Face, about 86 or 178 MB depending on your hardware. |
| [Voicebox](https://github.com/jamiepine/voicebox) | Open Voicebox and reload the editor to see its voices. The local helper passes it one line at a time. Only use voices you have permission to use.           |
| OpenRouter or DeepSeek                            | The service gets your topic. The editor sends the script it wrote back to the same service to pick pictures.                                                |
| ImagineArt video                                  | The editor sends scene descriptions that include your script to ImagineArt. It shows a price and asks before spending credits.                              |

Online services may charge your account. The editor keeps API keys in the tab's memory. We tested the connections with simulated accounts and a Voicebox stand-in. Real sign-in, paid clips and the Voicebox app still need testing.

## Start from source

With Node.js 22.12 or newer installed, open a terminal in the repository or the extracted `source/` folder.

```sh
npm ci
npm run local
```

To edit the app, run `npm run dev` and open the local address Vite prints. Run `npm test` for the logic and packaging checks. On Linux or macOS, install the `zip` and `unzip` commands for packaging and tests.

```sh
PW_CHANNEL=chrome npm run test:browser
npm run build:pages
npm run preview -- --outDir pages
```

The static preview in `pages/` includes its own desktop ZIP. The full app goes in `dist/`. See [Contributing](CONTRIBUTING.md) for browser setup and [how to add a look](CONTRIBUTING.md#add-a-look). For a security issue, follow [the reporting guide](SECURITY.md).

## Credits and license

Built by [ImagineArt](https://github.com/imagine-art) and licensed under [Apache 2.0](LICENSE).

Thanks to Kay Lousberg for the KayKit characters and sets, and to the people behind collage-motion, Tabler Icons, three.js, Rough.js and gl-transitions. The desktop voices use Kokoro through HeadTTS. Mediabunny saves the video. See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for the full credits and licenses.
