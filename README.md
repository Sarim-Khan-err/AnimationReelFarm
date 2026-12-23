<p align="center"><img src="public/mark.svg" width="64" height="64" alt="CreativeFarmPedia logo"></p>

<h1 align="center">CreativeFarmPedia</h1>

<p align="center">Copy any creator’s style. Type your idea, get the video.</p>

<p align="center">
  <a href="https://github.com/imagine-art/AnimationReelFarm/releases/latest/download/AnimationReelFarm-local.zip"><strong>Download for Windows, macOS or Linux</strong></a> · <a href="#run-it-on-your-computer">Setup</a> · <a href="https://github.com/imagine-art/AnimationReelFarm/releases/latest">Release notes</a>
</p>

<p align="center">
  <a href="https://github.com/imagine-art/AnimationReelFarm/releases/tag/v0.2.1"><img src="https://img.shields.io/badge/release-v0.2.1-7046db" alt="Release v0.2.1"></a>
  <a href="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/test.yml"><img src="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/test.yml/badge.svg?branch=main" alt="CI tests on main"></a>
  <a href="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/release.yml"><img src="https://github.com/imagine-art/AnimationReelFarm/actions/workflows/release.yml/badge.svg?branch=main" alt="Windows, macOS and Linux release checks"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22.12%2B-377a41" alt="Node.js 22.12 or newer"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-2765ae" alt="Apache 2.0 license"></a>
</p>

**CreativeFarmPedia** is a free directory of creators, sorted by how their videos are made. Open a creator, see their real profile and videos, and press **Create a video like this**. Type an idea and you get a finished vertical video with a script, a voice, pictures, captions and music. Every category and creator also has its own `SKILL.md`, `LOOK.md` and `DESIGN.md`, its colours, and one ZIP with all of it.

This repository holds everything: the website, the desktop app (AnimationReelFarm), the directory and the code that builds it. [How it fits together](docs/architecture.md).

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

## Make your first video

1. On the homepage or in **Creators**, press a card. Its window shows the creator's profile and best videos.
2. Press **Create a video like this**. The board opens with that style. You can also open **New video** and choose a creator or a category there. Nothing is made without a choice.
3. Say what your video is about. An idea is enough. If you have a script, paste it, with a short sentence for each scene.
4. Choose where to make it, and press **Create video**.

You don't choose tools. The style says what its videos need, and the app picks the rest: who writes the script, which voice reads it, and whether the scenes are animated on your device or made by a video tool. One line under the button says what will happen and what it costs. It asks for an account only when a step can't be done without one.

| Where           | What it means                                                                     |
| --------------- | --------------------------------------------------------------------------------- |
| **Online**      | On the website. Nothing to install.                                               |
| **My computer** | In the desktop app. Free, and your words never leave it. You write the script.    |
| **Both**        | In the desktop app. Your computer does what it can, and online tools do the rest. |

| Styles                                                               | How the scenes are made                                                |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Cartoons, Claymation, Paper cutouts, Pixel art, Stickman, Toy worlds | Animated on your device, free                                          |
| 3D cartoons, Anime, Cinematic                                        | By ImagineArt, with credits from your account. You see the price first |
| 3D explainers, Math and data, Motion graphics, Retro 3D              | Not yet. Their pages have the files                                    |

The guides and most of the creators are samples for now. The animated styles use six simple looks of our own, so they come close to a creator's style but don't match it yet.

When the video is ready, **Watch** it, **Edit** a picture or turn off the closing credit, and **Export** it. **Voice and music** on the board lets you change the voice, use your own recording or pick other music.

### Save the parts you need

In **Export**, drag the slider under your reel to pause on a frame. The arrow keys move it one frame at a time, and Page Up and Page Down move it one second. Select **Cover image** to save that frame as a 1080 × 1920 PNG.

For a video you can caption in another editor, switch off **Show captions in the video** before you save. **Captions** downloads an editable SRT file with the same base name as your video. Wait for any narration to finish so the timing matches.

**Voice only** saves a 48 kHz WAV with the pauses from your video. It leaves out the music and sound effects. The button appears when a voice or recording is ready.

## Six looks

These are smaller MP4 copies of reels we made with the built-in voices. [Get the exact scripts and fact sources](docs/reels/README.md) to make your own versions.

| Look     | Reel                                                              | Voice  |
| -------- | ----------------------------------------------------------------- | ------ |
| Toy      | [Why does coffee wake you up?](docs/reels/toy.mp4)                | Bella  |
| Clay     | [An octopus has three hearts](docs/reels/clay.mp4)                | Fenrir |
| Paper    | [Why do paper cuts hurt so much?](docs/reels/paper.mp4)           | Bella  |
| Cartoon  | [Why do cats knock things off tables?](docs/reels/cartoon.mp4)    | Emma   |
| Stickman | [Why does thunder come after lightning?](docs/reels/stickman.mp4) | Fenrir |
| Pixel    | [What if the moon vanished tonight?](docs/reels/pixel.mp4)        | Emma   |

## Your audio and video

Bella, Fenrir and Emma are free English voices. They're available in the desktop app and the web build. **Preview voice** plays a short MP3 that comes with the app. It won't read your script or download the voice model.

The first time you press **Create video** with a built-in voice, your browser gets code from jsDelivr and voice files from Hugging Face. The model is about 86 MB with compatible WebGPU graphics or 178 MB on the CPU. If the graphics version fails, the browser may download the CPU model too. Your device reads the script.

All three voices share the model. The browser can reuse it in the same profile on the same site. Switching between the web and desktop apps, clearing site data or running low on storage can mean another download. [More on voice speed and caching](docs/speed.md#built-in-voices).

For a recording, choose **Use my own audio** and select an MP3, WAV or M4A up to 50 MB and three minutes long. The editor estimates caption timing from pauses and word lengths. Read the script as written and pause briefly between sentences.

Reels run up to three minutes at 1080 × 1920 and 30 frames per second. The editor tries MP4 first, then WebM. If you can't save either format, try desktop Chrome. We verified MP4 export in Chrome on Linux.

Toy and Clay need WebGL 2. Try Paper if your device struggles with 3D. See [the speed tests](docs/speed.md) for timings on a laptop.

## What stays on your device?

The app has no server of its own and no analytics. Your recording and your video stay on your device. The profiles and videos of creators come straight from Instagram, in its own player.

**A remix link contains your script.** Anyone with it can read the words, see your look and picture changes and edit a copy. Links also keep your music setting, including **No music**. Older links use **Match the style**. Links leave out the voice choice and recording. Send the saved video if you want someone else to hear your narration. A `localhost` link only works on your computer while the app is running.

### Services you can connect

| When you choose                                   | What happens                                                                                                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Voicebox](https://github.com/jamiepine/voicebox) | Desktop app only. Open Voicebox and reload the editor to see its voices. The local helper passes it one line at a time. Only use voices you have permission to use. |
| OpenRouter or DeepSeek                            | The service gets your idea. The editor sends the script it wrote back to the same service to pick pictures.                                                         |
| ImagineArt video                                  | The editor sends scene descriptions that include your script to ImagineArt. It shows a price and asks before spending credits.                                      |

Online services may charge your account. The editor keeps API keys in the tab's memory. We tested the connections with simulated accounts and a Voicebox stand-in. Real sign-in, paid clips and the Voicebox app still need testing.

## Start from source

With Node.js 22.12 or newer installed, open a terminal in the repository root or the `source/` folder inside the extracted desktop ZIP.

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

Thanks to Kay Lousberg for the KayKit characters and sets, and to the people behind collage-motion, Tabler Icons, three.js, Rough.js and gl-transitions. The built-in voices use Kokoro through HeadTTS. Mediabunny saves the video. See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for the full credits and licenses.
