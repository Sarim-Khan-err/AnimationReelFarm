// The editor used to live at the address of the homepage. Links to a shared reel from that time still open it.
export function forward() {
  if (!/^#[rm]=/.test(location.hash)) return false;
  location.replace(`./editor.html${location.hash}`);
  return true;
}
