// Reads single files out of a ZIP that factory/publish/zip.js made, so that a page can show a whole folder without
// hundreds of downloads.
const END = 0x06054b50; // 'PK' and the kind of part
const ENTRY = 0x02014b50;

// In: the bytes of a ZIP   Out: a Map from each path to a function that gives its bytes
export function unzip(buffer) {
  const view = new DataView(buffer);
  const end = buffer.byteLength - 22;
  if (end < 0 || view.getUint32(end, true) !== END) throw new Error('This is not one of our ZIP files');
  const names = new TextDecoder();
  const files = new Map();
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left; left--) {
    if (view.getUint32(at, true) !== ENTRY) throw new Error('The ZIP is damaged');
    const [size, nameLength, start] = [
      view.getUint32(at + 20, true),
      view.getUint16(at + 28, true),
      view.getUint32(at + 42, true),
    ];
    const name = names.decode(new Uint8Array(buffer, at + 46, nameLength));
    files.set(name, async () => {
      const packed = new Uint8Array(buffer, start + 30 + nameLength, size);
      const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    });
    at += 46 + nameLength;
  }
  return files;
}
