// The four times of day. A look sets the sky, the clouds, the sun, the fog and the last colour step, so one shot can
// never mix the light of two. Colours are what you see on the screen (sRGB). Change these numbers first.
// sun: where the light comes from, as [azimuth, height] in degrees. Azimuth 0 = north, 90 = west, 180 = south, -90 = east.
// land: a tint on everything that is not sky. It pushes the ground down when the sky should be the bright thing.
export const LOOKS = {
  // 14:00 in summer: deep blue above, white towers of cloud, short shadows
  day: {
    sun: [205, 48], sunColor: '#fff4e2', sunPower: 2.9, skyLight: '#a9b8f2', groundLight: '#d6cdbf', ambient: 1.55,
    zenith: '#1d5fc9', mid: '#4d9be8', horizon: '#d3ebf7', warm: '#fff0d8', fog: '#cfe2f2', fogDensity: 0.0024,
    cloud: ['#fffefa', '#eef4fc', '#b8cdec', '#86a4d8'], stars: 0, glow: 0.5, exposure: 1.02,
    shadowTint: [0.9, 0.94, 1.12], lightTint: [1.02, 1.01, 0.98], saturation: 1.12, bloom: 0.3, shafts: 0.35, land: [1, 1, 1],
  },
  // 17:30: low yellow sun, pink on the clouds, long shadows
  gold: {
    sun: [98, 13], sunColor: '#ffc27a', sunPower: 3.1, skyLight: '#9a9fe0', groundLight: '#d9b7a4', ambient: 1.2,
    zenith: '#3f6fc4', mid: '#93b4e2', horizon: '#ffdfae', warm: '#ffb765', fog: '#f1d2b4', fogDensity: 0.0032,
    cloud: ['#fff2d2', '#ffd3a2', '#d79aa6', '#7d7cb8'], stars: 0, glow: 1.0, exposure: 1.0,
    shadowTint: [0.93, 0.9, 1.14], lightTint: [1.05, 1.0, 0.92], saturation: 1.1, bloom: 0.42, shafts: 0.9, land: [1, 0.98, 0.98],
  },
  // 18:40: the sun is gone, violet above, orange at the bottom, the first lamps
  dusk: {
    sun: [84, 3.5], sunColor: '#ff9a6c', sunPower: 1.25, skyLight: '#7b7fd6', groundLight: '#94708f', ambient: 1.05,
    zenith: '#1f2a6e', mid: '#6a5cb0', horizon: '#ff9f78', warm: '#ff7f5a', fog: '#b98aa8', fogDensity: 0.0042,
    cloud: ['#ffc08e', '#ee8a86', '#8b5f9f', '#48407f'], stars: 0.35, glow: 1.1, exposure: 1.04,
    shadowTint: [0.9, 0.88, 1.16], lightTint: [1.06, 0.99, 0.95], saturation: 1.1, bloom: 0.55, shafts: 0.55, land: [0.8, 0.78, 0.92],
  },
  // night rain: steel blue, no stars, the lamps glow in the wet air
  rain: {
    sun: [150, 40], sunColor: '#9db4e6', sunPower: 0.7, skyLight: '#5a6ba8', groundLight: '#3a4166', ambient: 1.0,
    zenith: '#0b1330', mid: '#1c2a52', horizon: '#3f5486', warm: '#6d80b8', fog: '#33446f', fogDensity: 0.009,
    cloud: ['#5a6c9e', '#3d4d7e', '#26335c', '#172042'], stars: 0, glow: 0.1, exposure: 1.1,
    shadowTint: [0.86, 0.93, 1.12], lightTint: [1.04, 1.0, 0.96], saturation: 0.82, bloom: 0.8, shafts: 0, land: [0.34, 0.42, 0.68], rain: 1,
  },
  // 21:00: blue night, never black, one bright thing in the sky
  night: {
    sun: [150, 38], sunColor: '#a9c0ff', sunPower: 0.75, skyLight: '#4656a8', groundLight: '#34365f', ambient: 0.85,
    zenith: '#080f38', mid: '#1b2f74', horizon: '#5268ae', warm: '#7f8fd0', fog: '#3a4a86', fogDensity: 0.004,
    cloud: ['#8fa4dc', '#5e74b8', '#39498a', '#232e64'], stars: 1, glow: 0.35, exposure: 1.1,
    shadowTint: [0.88, 0.92, 1.16], lightTint: [1.03, 1.0, 0.97], saturation: 1.05, bloom: 0.7, shafts: 0.12, land: [0.3, 0.38, 0.72],
  },
};
// The direction towards the sun, for a look or for [azimuth, height]
export function sunVector([azimuth, height], out) {
  const a = (azimuth * Math.PI) / 180;
  const h = (height * Math.PI) / 180;
  return out.set(-Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}
