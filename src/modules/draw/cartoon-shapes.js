// Small shapes that the places of the Cartoon look are made of. Edges are soft, only the character has a dark outline.
const EDGE = 'rgba(70, 50, 120, 0.16)';

export function flat(ctx, colour, x, y, w, h) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}
export function dot(ctx, colour, x, y, r) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
export function fill(ctx, colour, path) {
  ctx.beginPath();
  path();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 6;
  ctx.stroke();
}
export function ring(ctx, colour, path) {
  ctx.beginPath();
  path();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 6;
  ctx.stroke();
}
// One colour that slowly becomes another, from the top of the picture down to the ground.
export function sky(ctx, top, low) {
  const air = ctx.createLinearGradient(0, 100, 0, 1150);
  air.addColorStop(0, top);
  air.addColorStop(1, low);
  flat(ctx, air, -40, -40, 1160, 2000);
}
// Land below a smooth line through the points x, y, x, y and so on.
export function curve(ctx, colour, points) {
  fill(ctx, colour, () => {
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length - 2; i += 2) {
      const last = i === points.length - 4;
      const [x, y] = [points[i + 2], points[i + 3]];
      const end = last ? [x, y] : [(points[i] + x) / 2, (points[i + 1] + y) / 2];
      ctx.quadraticCurveTo(points[i], points[i + 1], ...end);
    }
    ctx.lineTo(1130, 1970);
    ctx.lineTo(-50, 1970);
    ctx.closePath();
  });
}
// It leaves the picture on the right and comes back on the left.
export function cloud(ctx, colour, x, y, size) {
  const left = ((x + 200) % 1500) - 200;
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const [dx, dy, r] of [
    [-78, 8, 34],
    [-26, -14, 50],
    [40, -4, 42],
    [88, 14, 28],
  ]) {
    ctx.moveTo(left + (dx + r) * size, y + dy * size);
    ctx.arc(left + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
  }
  ctx.roundRect(left - 112 * size, y + 6 * size, 228 * size, 36 * size, 18 * size);
  ctx.fill();
}
