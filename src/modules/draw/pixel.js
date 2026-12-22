const PAL =
  '131630 21264F 465386 6475AC 92ACCA DFEFFC FFF7D9 FFDE65 DBA539 995323 B82F46 FE5A58 FF936B 452353 7F3F84 AC68AB DB94C7 007886 21B5AE 80E5B6 134331 397345 93BC55 C6DE7A'
    .split(' ')
    .map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
const cache = new Map();
export function quantize(lowX) {
  const { width: w, height: h } = lowX.canvas,
    im = lowX.getImageData(0, 0, w, h),
    d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    let p = cache.get(key);
    if (!p) {
      let b = 1e9;
      for (const q of PAL) {
        const e = (q[0] - d[i]) ** 2 + (q[1] - d[i + 1]) ** 2 + (q[2] - d[i + 2]) ** 2;
        if (e < b) {
          b = e;
          p = q;
        }
      }
      cache.set(key, p);
    }
    d[i] = p[0];
    d[i + 1] = p[1];
    d[i + 2] = p[2];
    d[i + 3] = 255;
  }
  lowX.putImageData(im, 0, 0);
}

// Pixel backgrounds are drawn on the same grid as the sprite. A tiled floor runs under every scene.
export function pixelBg(ctx, name, t, ground, { cell, bg }, props) {
  const tile = (colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x) * cell, Math.round(y) * cell, w * cell, h * cell);
  };
  const floor = Math.round(ground / cell);
  const night = name === 'night';
  const room = name === 'room';
  tile(night ? '#131630' : room ? '#452353' : bg, -6, -6, 150, 252);
  if (room) {
    for (let x = 0; x < 140; x += 9) tile('#7F3F84', x, 0, 2, floor - 6);
    tile('#DBA539', 0, floor - 7, 135, 2);
  } else if (night) {
    for (let i = 1; i < 50; i++) {
      const x = (i * 41) % 135;
      const y = (i * i * 89) % 146;
      tile('#DFEFFC', x, y, 1, 1);
      if (i % 7 === 0) {
        tile('#FFDE65', x - 1, y, 3, 1);
        tile('#FFDE65', x, y - 1, 1, 3);
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = ((i * 49 + 12 + t * 2) % 170) - 24;
      const y = 18 + ((i * 51) % 64);
      tile('#DFEFFC', x, y, 34, 4);
      tile('#DFEFFC', x + 5, y - 5, 22, 6);
      tile('#DFEFFC', x + 11, y - 8, 10, 4);
    }
    if (!props.some((p) => p.icon === 'sun')) {
      tile('#FFDE65', 108, 16, 12, 16);
      tile('#FFDE65', 106, 19, 16, 10);
    }
  }
  if (name === 'city') {
    for (let i = -1; i < 10; i++) {
      const x = i * 16;
      const y = floor - 36 - ((i * i * 19) % 62);
      tile(i % 2 ? '#465386' : '#6475AC', x, y, 16, floor - y);
      for (let row = y + 4; row < floor; row += 9)
        for (let col = x + 2; col < x + 14; col += 6) tile('#92ACCA', col, row, 4, 5);
    }
  } else if (!room) {
    for (let l = 0; l < 3; l++) {
      const colour = (night ? ['#465386', '#21264F', '#452353'] : ['#397345', '#93BC55', '#C6DE7A'])[l];
      for (let x = -3; x < 140; x += 3) {
        const h = Math.round(33 - 11 * l + 8 * Math.sin(x * 0.08 + l + t * 0.06));
        tile(colour, x, floor - h, 3, h);
      }
    }
  }
  tile('#995323', 0, floor, 135, 72);
  tile(room || night ? '#6475AC' : '#397345', 0, floor, 135, 6);
  tile(room || night ? '#92ACCA' : '#93BC55', 0, floor, 135, 2);
  for (let row = 0; row < 8; row++) {
    const y = floor + 6 + row * 8;
    tile('#452353', 0, y, 135, 1);
    for (let x = (row % 2) * 8 - 16; x < 135; x += 16) {
      tile('#452353', x, y, 1, 8);
      tile('#DBA539', x + 1, y + 1, 8, 1);
    }
  }
}
