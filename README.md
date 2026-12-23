<p align="center"><img src="public/mark.svg" width="64" height="64" alt="AnimationReelFarm logo"></p>

<h1 align="center">AnimationReelFarm</h1>

<p align="center">Turn a script into an animated reel with captions and music, right in your browser.</p>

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

<p align="center">
  <a href="docs/reels/clay.mp4"><img src="docs/demo.gif" width="760" alt="An octopus script becomes a Clay reel. The editor switches to Pixel and drags the slider to choose a cover."></a>
</p>

<p align="center"><a href="docs/reels/clay.mp4">Watch with sound</a> · <a href="#six-looks">See all six looks</a> · <a href="#start-from-source">Run from source</a></p>

AnimationReelFarm is a free text-to-video editor for vertical videos, including Reels and YouTube Shorts. It picks pictures for each line, animates them and times the captions. You can swap a picture while the preview plays. All six looks work without an account or API key.

**New in v0.2.0** · Follow the eight-step guide, preview voices and music, and undo picture changes one scene at a time. Save the video with or without captions, then download the cover, subtitles and narration separately. **v0.2.1** fixes a share link that could freeze the page, along with smaller faults in subtitles, undo and keyboard control.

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

The app opens on the homepage of the directory. Choose **New video** to open the board, pick a category or a creator to copy, leave the script box empty and press **Create video**. You'll get a short explanation of why coffee wakes you up. Switch to another style while it plays to see the same story in it.

For your own reel, paste a few sentences or choose **Help me write one**. Give each line something to draw. "A cat taps a mug" works better than "Something happened."

To start from a creator instead, search for them or for a category, open the page and press **Create video**. The board opens with that one already chosen. Nothing is chosen for you anywhere else, and a video can't be made without a choice. The creators are samples for now.

### Make a reel in eight steps

Both the web and desktop builds open with all the settings together. Select **Style** to work through them one at a time. **All settings** takes you back to the full view.

| Step      | What to do                                                                                                                                                |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Style  | Choose the category or creator whose style you want to copy. You can switch styles during playback.                                                       |
| 2. Script | Type a short sentence for each scene or choose **Use an example**.                                                                                        |
| 3. Voice  | Preview a free English voice, add your own recording or skip narration.                                                                                   |
| 4. Music  | Keep **Match the style** or choose **Curious**, **Calm** or **Quest**. **Play sample** plays six seconds. **No music** keeps narration and sound effects. |
| 5. Create | Select a row to change it, then press **Create video**.                                                                                                   |
| 6. Watch  | Tap the reel to pause or resume. If you chose a voice, the reel starts again when the narration is ready.                                                 |
| 7. Edit   | Jump to a line and swap a picture. Use **Undo** or **Redo** on that line to compare versions. You can turn off the closing credit too.                    |
| 8. Export | Press **Save video** and keep the tab open until the download starts.                                                                                     |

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

The web version keeps your script, recording and video on your device. It has no account fields or analytics. The desktop version can also run offline with music or your recording.

**A remix link contains your script.** Anyone with it can read the words, see your look and picture changes and edit a copy. Links also keep your music setting, including **No music**. Older links use **Match the style**. Links leave out the voice choice and recording. Send the saved video if you want someone else to hear your narration. A `localhost` link only works on your computer while the app is running.

### Extras in the desktop version

| When you choose                                   | What happens                                                                                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Voicebox](https://github.com/jamiepine/voicebox) | Open Voicebox and reload the editor to see its voices. The local helper passes it one line at a time. Only use voices you have permission to use. |
| OpenRouter or DeepSeek                            | The service gets your topic. The editor sends the script it wrote back to the same service to pick pictures.                                      |
| ImagineArt video                                  | The editor sends scene descriptions that include your script to ImagineArt. It shows a price and asks before spending credits.                    |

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
