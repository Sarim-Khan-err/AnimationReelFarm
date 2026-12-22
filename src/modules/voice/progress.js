// Turns the reports of the voice library into one number from 0 to 1 that never goes back.
// Each report already counts all files together. The big voice file joins last, so smaller totals are not shown.
const BIG = 20e6; // bytes

export function downloadProgress(onProgress) {
  let best = 0;
  return ({ loaded, total }) => {
    if (!(total > BIG)) return;
    best = Math.max(best, Math.min(1, loaded / total));
    onProgress(best);
  };
}
