# Try AnimationReelFarm on a real device

Use the unreleased local preview for these checks. The v0.1.0 download predates the guide. Try the web build in Safari on an iPhone and a Mac, then Chrome on Android. Repeat on a computer with the desktop build from the same source. Record the device, browser version, build and any step that fails.

Open a new tab. Rotate the phone or resize the window. All eight steps should fit without scrolling sideways. The first five should be available right away. Check that the full settings view lets you make a reel directly, then select **Script** to try the guide.

## Make a reel in eight steps

1. In **Script**, choose **Help me write one** and enter a topic. Copy the request into Notes and check that it includes the topic. Paste a few numbered sentences into the answer field. **Use this script** should remove the numbers. Choose **Use an example** for the rest of this run.
2. In **Style**, pick Paper. Without WebGL 2, Paper should come first and Toy and Clay should be absent. On the web build, check that **Desktop version** opens the download dialog.
3. In **Voice**, try **Preview voice** for Bella, Fenrir and Emma. Each should play a short sample without a model download. Change voices during playback and check that the old sample stops. Choose **No voice, music only**.
4. In **Music**, try **Play sample** with **Match the style**, **Curious**, **Calm** and **Quest**. With **No music** selected, the sample button should be disabled. Choose **Calm**, go **Back**, then return to Music and check the choice.
5. In **Create**, check the script, style, voice and music. Open the style row, change the look and check the summary again. Try **All settings** and **Review settings**. Press **Make my reel** and time the first frame. Aim for 15 seconds or less on Android.
6. In **Watch**, tap the reel to pause and resume. Check that the captions fit and that you hear Calm. Watch, Edit and Export should now be available.
7. In **Edit**, try each available look. Tap a line and change a picture. Change the words in a different line and make the reel again. Your picture should stay.
8. In **Export**, try **Back to editing**, then return and choose **Save video**. Switch to another app briefly and come back. Check the downloaded file for sound, captions and smooth playback at the start, middle and end. If saving fails, check for a useful message.

## Check the downloads

- Swap a picture, add a second one, then use **Undo** and **Redo** on that scene. A change in another scene should stay in place.
- Drag the slider or use the arrow keys to pause on a frame. Download **Cover image** and check that the 1080 × 1920 PNG matches the paused frame. Try a frame with captions and one without.
- Turn off **Show captions in the video**. Save the video and **Captions**. Open the SRT alongside the video in a player that supports subtitles. Check that each line follows the scene changes and that toggling the player’s subtitles hides all captions.
- When the voice is ready, save **Voice only**. Check the pauses against the video. The WAV should contain no music or effects.

## Check narration and links

- Choose **Use my own audio** and select a short recording of yourself reading the script. Pick **No music**. The captions should follow pauses. The saved video should keep your recording and scene effects without a backing track.
- If **Share** appears after saving, press it and cancel. You should return to the same reel without an error. Choose **Copy a link to this reel** and open it in a new tab. Check the words, look and picture changes. Press **Make your own** and verify that **No music** remains selected and the recording is absent.
- On Wi-Fi, make a short English reel with Bella and Calm. Expect about 86 MB for compatible WebGPU or 178 MB for the CPU. A graphics failure can trigger both downloads. The reel should play with music while you wait, then restart with narration. Wait for **Save video** to replace **Save without the voice** and check the exported narration.
- Copy a link to the narrated reel and open it in a fresh tab. Check that it keeps Calm and omits Bella. Choose **Make your own** and select Bella again on the same site in the same browser profile. If the browser kept the model, the voice menu should say so. See [voice caching](speed.md#built-in-voices) for storage limits.

## Check accessibility

On a Mac with Keyboard Navigation enabled, use Tab and Shift-Tab to reach the controls. Try Left and Right on the step buttons, Home and End to reach the first and last available steps, arrow keys on the looks, Escape in a dialog and Enter to make and save a reel. Keep track of keyboard focus as each step opens.

Turn on Reduce Motion and VoiceOver or TalkBack. Reload. The previews should stay still and the box should open without moving. Check that the reader announces the current step and progress, names each control and lets you read the script, including on a shared link. Restore your settings afterward.
