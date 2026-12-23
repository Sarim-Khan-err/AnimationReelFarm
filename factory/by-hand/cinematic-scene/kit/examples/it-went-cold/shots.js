// The film "It went cold". One entry for each shot. How to read a shot: see "The shot list" in RECIPE.md.
// One unit is 10 cm. Every pair [a, b] goes from a to b during the shot.
const window1 = { cookie: 'window', color: '#ffdca8', soft: 0.5, spread: 11 };

export const shots = [
  // The end of the story comes first, and the cup still steams
  {
    name: '1-cup', seconds: 5, room: { floor: 'wood', wall: { away: 14 } },
    things: [{ what: 'cup', turn: -35 }],
    key: { ...window1, from: [-20, 17, -16], to: [[0.4, 0.6, 0], [-0.4, 0.6, 0]], power: 7 }, fill: { power: 0.03 }, air: { haze: 0.0028, dust: 0.7 },
    camera: { around: [-14, 2], up: 9, far: [10.4, 9.6], to: [0, 1.9, 0], lens: 50, blur: 0.13 },
  },
  // Close. The front edge is sharp, everything behind it melts
  {
    name: '2-rim', seconds: 5, room: { floor: 'wood', wall: { away: 14 } },
    things: [{ what: 'cup', turn: 150 }],
    key: { ...window1, from: [-14, 15, -20], to: [0, 0.8, 0], power: 2.8 }, shine: 0.3, fill: { power: 0.02 }, air: { haze: 0.0016, dust: 0.45 },
    camera: { around: [24, 14], up: [15, 13], far: 8.6, to: [0.1, 1.5, 0], lens: 85, blur: 0.17, focus: [0.15, 0.9, 0.45] },
  },
  // The phone takes the light. The cup waits behind it, out of focus
  {
    name: '3-phone', seconds: 5, room: { floor: 'wood', wall: { away: 14 } },
    things: [{ what: 'phone', at: [-0.1, 0, 2.1], turn: 12, ring: 0.7 }, { what: 'cup', at: [0.35, 0, -1.5], turn: -20, fade: [0.7, 0.5] }],
    key: { ...window1, from: [-20, 15, -16], to: [0.6, 0.6, -2.2], power: 4, color: '#ffd9ae' }, fill: { power: 0.03 }, air: { haze: 0.002, dust: 0.45 },
    camera: { around: [-9, -3], up: [17, 16], far: [9.6, 9], to: [0, 1.5, 0.9], lens: 50, blur: 0.15, focus: [0, 0.1, 2.0] },
  },
  // The sun moves on. The light leaves the cup, and the last steam goes
  {
    name: '4-light-leaves', seconds: 7, room: { floor: 'wood', wall: { away: 14 } },
    things: [{ what: 'cup', turn: -60, fade: [0.8, 0] }, { what: 'phone', at: [-1.7, 0, 0.5], turn: 24, glow: 0 }],
    key: { ...window1, from: [-20, 15, -14], to: [[-0.2, 0.6, 0], [5.4, 0.6, -2.6]], power: [6.5, 5], color: '#ffc98a' }, fill: { power: 0.045, color: '#7f98d0' }, air: { haze: 0.0028, dust: 0.8 },
    camera: { around: [10, 0], up: 7, far: [11.5, 13], to: [0, 2.3, 0], lens: 50, blur: 0.12 },
  },
  // Another morning. New light, a new cup, no phone
  {
    name: '5-tomorrow', seconds: 5, room: { floor: 'wood', wall: { away: 14 } },
    things: [{ what: 'cup', turn: 35 }, { what: 'book', at: [-1.9, 0, -1.5], turn: -18 }],
    key: { from: [16, 17, -17], to: [[0.3, 0.6, 0], [-0.3, 0.6, 0]], cookie: 'leaves', spread: 12, color: '#ffe9c4', power: 7.5, soft: 0.45 }, fill: { power: 0.06 }, air: { haze: 0.0026, dust: 0.7 },
    camera: { around: [12, 2], up: 9, far: [9.8, 9.2], to: [0, 1.9, 0], lens: 50, blur: 0.13 },
  },
];
