// Palettes. KITCHEN is our own: 32 colours in six ramps. In each ramp the hue turns a little (shadows to blue or purple, lights to yellow).
// PICO8 is by Lexaloffle Games and free under CC0 (lexaloffle.com/pico-8.php?page=faq).
// More palettes: lospec.com/palette-list. Each page names the author. Lospec states no licence for all of them, so read the page of
// the palette, name its author, download the .hex file there and load it with fromHex(text).
export const KITCHEN = {
  colours: ["#161226", "#f7f4ff", "#0d1026", "#161c3d", "#222d5c", "#34457f", "#262b42", "#454c6c", "#6c7696", "#9ba6c4", "#cfd8ea", "#3a1428", "#7a2030", "#c2371f", "#f0641c", "#ff9a26", "#ffcb4a", "#fff0a0", "#3f2220", "#6b3a22", "#9a5b2c", "#c98a44", "#e8b870", "#f8dca6", "#fff3d6", "#173a3a", "#2a7a5a", "#63c27a", "#2f6fd0", "#6fc0ff", "#5a2f5e", "#a9572f"],
  ink: 0, white: 1, night: [2, 3, 4, 5], steel: [6, 7, 8, 9, 10, 1], fire: [11, 12, 13, 14, 15, 16, 17], bread: [24, 23, 22, 21, 20, 19, 18], wood: [18, 19, 31, 20, 21], green: [25, 26, 27], blue: [28, 29],
};
export const PICO8 = { colours: ["#000000", "#1D2B53", "#7E2553", "#008751", "#AB5236", "#5F574F", "#C2C3C7", "#FFF1E8", "#FF004D", "#FFA300", "#FFEC27", "#00E436", "#29ADFF", "#83769C", "#FF77A8", "#FFCCAA"], ink: 0, white: 7 };
export const fromHex = (text) => text.split(/\s+/).filter((l) => /^#?[0-9a-f]{6}$/i.test(l)).map((l) => (l[0] === "#" ? l : `#${l}`));
