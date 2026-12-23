#!/usr/bin/env node
// From a scene to a finished vertical video with sound.
//   node engine/tools/make.mjs examples/choose-a-breakfast --out breakfast.mp4 --mood menu --voice am_fenrir
//   node engine/tools/make.mjs examples/choose-a-breakfast --sheet 1,7,14,23        only look: one picture with these moments
// Options: --mood <menu|harbour|none>  --voice <speaker>  --seconds <first n seconds>  --fps 30
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { renderExplainer } from "../core/render/render-video.mjs";
import { startStaticServer, REPO_ROOT, resolvePythonBin } from "../core/render/server.mjs";
import { launchHeadlessBrowser, resolveTargetUrl } from "../core/render/browser.mjs";

const args = process.argv.slice(2), opt = (name, or = null) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
const target = args[0], here = import.meta.dirname, py = resolvePythonBin({ imaging: true });
if (!target || target.startsWith("--")) { console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 6).join("\n")); process.exit(1); }
const work = fs.mkdtempSync(path.join(os.tmpdir(), "make-")), file = (n) => path.join(work, n);
const python = (script, ...rest) => execFileSync(py, [path.join(here, script), ...rest], { stdio: "inherit" });

// 1. open the scene once: how long is it, which sounds and sentences does it ask for
const where = resolveTargetUrl(target, "", REPO_ROOT), srv = await startStaticServer({ rootDir: REPO_ROOT, extraMount: where.extraMount }), browser = await launchHeadlessBrowser();
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
page.on("pageerror", (e) => console.error("The scene has an error:", e.message));
await page.goto(`${srv.baseUrl}${where.urlPath}?aspect=9:16&capture=1`, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
const plan = await page.evaluate(() => ({ duration: window.DUR, events: (window.EV || []).filter((e) => e.sfx), lines: window.SAY || [] }));

if (opt("sheet")) {
  const shots = [];
  for (const t of opt("sheet").split(",")) { await page.evaluate((s) => window.seekTo(s), Number(t)); shots.push(file(`${shots.length}.png`)); fs.writeFileSync(shots.at(-1), await page.screenshot({ type: "png" })); }
  const out = path.resolve(opt("out", "sheet.png"));
  execFileSync(py, ["-c", "import sys\nfrom PIL import Image\na=[Image.open(f).convert('RGB').resize((540,960),Image.LANCZOS) for f in sys.argv[2:]]\no=Image.new('RGB',(548*len(a)-8,960),'white')\nfor i,m in enumerate(a): o.paste(m,(548*i,0))\no.save(sys.argv[1])", out, ...shots]);
  await browser.close(); await srv.close(); console.log(out); process.exit(0);
}
await browser.close(); await srv.close();

// 2. voice and sound
if (opt("seconds")) plan.duration = Math.min(plan.duration, Number(opt("seconds")));
if (opt("voice") && plan.lines.length) {
  fs.writeFileSync(file("lines.json"), JSON.stringify(plan.lines));
  python("voice.py", "--lines", file("lines.json"), "--out-dir", file("voice"), "--speaker", opt("voice"));
  plan.voice = JSON.parse(fs.readFileSync(file("voice/voice.json"), "utf8"));
}
fs.writeFileSync(file("plan.json"), JSON.stringify(plan));
python("sound.py", "--plan", file("plan.json"), "--mood", opt("mood", "menu"), "--out", file("raw.wav"));
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file("raw.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", file("sound.wav")]);

// 3. every frame, then one file
const out = path.resolve(opt("out", "video.mp4"));
await renderExplainer({ target, aspect: "9:16", fps: Number(opt("fps", 30)), duration: plan.duration, outMp4: out, audioPath: file("sound.wav") });
fs.rmSync(work, { recursive: true, force: true });
console.log(`${out}  (${plan.duration.toFixed(1)} s)`);
