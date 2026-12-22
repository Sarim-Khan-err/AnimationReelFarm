// Which scene is on screen at t seconds. After the end, it stays on the last one.
export function sceneAt(board, t) {
  const i = board.scenes.findIndex((s) => t < s.start + s.dur);
  return i < 0 ? board.scenes.length - 1 : i;
}
