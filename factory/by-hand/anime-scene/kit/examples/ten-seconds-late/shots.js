// The film "Ten seconds late". One entry for each shot. How to read a shot: see "The shot list" in RECIPE.md.
export const shots = [
  // The train leaves without her. The camera creeps closer, 0.6 m in 5 seconds
  {
    name: '1-crossing', seconds: 5, look: 'day', town: 20.4, wind: 1.3,
    clouds: [{ kind: 'bank', at: [30, 0], size: [70, 20], haze: 0.15 }, { kind: 'tower', at: [6, 1], size: [36, 30] }, { kind: 'small', at: [-18, 26], size: [22, 9] }],
    hero: { at: [-11.6, -32.2], facing: 4, look: [6, -4] },
    from: { at: [-11.3, 1.25, -27.4], yaw: 4, pitch: 14, fov: 58 }, to: { at: [-11.3, 1.3, -28.0] },
  },
  // She turns her back on the station and walks. The camera follows more slowly than she goes, so she gets smaller
  {
    name: '2-north-road', seconds: 5, look: 'day', town: 60,
    clouds: [{ kind: 'bank', at: [-26, 0], size: [80, 20], haze: 0.15 }, { kind: 'tower2', at: [-3, 2], size: [38, 30], flip: true }, { kind: 'small', at: [14, 25], size: [24, 9] }],
    hero: { at: [-12.5, -63.2], facing: 0, pose: 'walk', speed: 1.05 },
    from: { at: [-11.7, 1.2, -58.4], yaw: 1, pitch: 13, fov: 56 }, to: { at: [-11.7, 1.3, -60] },
  },
  // The river path, low sun ahead of her, light through the trees
  {
    name: '3-river-path', seconds: 6, look: 'gold', town: 43.4, wind: 1.2,
    clouds: [{ kind: 'bank', at: [120, 1], size: [80, 20], haze: 0.1 }, { kind: 'tower2', at: [72, 1], size: [46, 40], flip: true }],
    hero: { at: [-6, -93], facing: 90, pose: 'walk', speed: 0.9 },
    from: { at: [1, 4.4, -92.4], yaw: 94, pitch: 9, fov: 55 }, to: { at: [-1.4, 4.5, -92.4] },
  },
  // Four seconds without words: what she sees when she looks up. The sun stands high here, only to send light through the branches.
  // 0.6 s longer than in film.json, because it melts into the next shot
  {
    name: '4-branches', seconds: 4.6, look: 'gold', town: 70, wind: 1.5, sky: { sun: [97, 50], shafts: 1.7 },
    clouds: [], hero: null,
    from: { at: [-17.8, 3.6, -92.6], yaw: 94, pitch: 44, fov: 60 }, to: { pitch: 50 },
  },
  // The first stars over the river. The camera stands almost still
  {
    name: '5-first-stars', seconds: 6, look: 'dusk', town: 90, sky: { sun: [16, 4] },
    clouds: [{ kind: 'bank', at: [34, 1], size: [60, 17], haze: 0.05 }, { kind: 'bank', at: [-12, 2], size: [64, 15], flip: true }],
    star: { at: [13, 35], angle: 204, from: 2.4, seconds: 1.1 },
    hero: { at: [-12, -95.2], facing: 0, look: [0, -20] },
    from: { at: [-12, 4.95, -88.6], yaw: 0, pitch: 11, fov: 56 }, to: { at: [-12, 4.95, -89.2], pitch: 12 },
  },
];
