// The colours and the pen of the Cartoon character.
export const COLOURS = {
  ink: '#1C1030',
  hair: '#3A1A6E',
  hairLight: '#5B34A0',
  skin: '#E9A877',
  blush: '#F0675A',
  hoodie: '#7C5CFF', // ImagineArt purple
  hoodieDark: '#5A3BD6',
  yellow: '#FFC83A',
  white: '#FFFFFF',
};
export const INK = 9; // how thick the outline is

// Fills the current path and draws its outline.
export function both(ctx, fill, width = INK) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = COLOURS.ink;
  ctx.lineWidth = width;
  ctx.stroke();
}
export function line(ctx, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
