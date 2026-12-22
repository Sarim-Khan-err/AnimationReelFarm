// How far the mouth is open for each sound that the voice makes: 0 is shut, 1 is wide.
// The voice library names 15 mouth shapes. "PP" is also m and b, where the lips meet.
const OPEN = {
  sil: 0,
  PP: 0,
  FF: 0.12,
  TH: 0.25,
  DD: 0.25,
  kk: 0.3,
  CH: 0.3,
  SS: 0.18,
  nn: 0.22,
  RR: 0.35,
  aa: 1,
  E: 0.7,
  I: 0.5,
  O: 0.85,
  U: 0.45,
};

// In:  one answer of the voice, { visemes, vtimes, vdurations } in milliseconds, and where it starts in the clip
// Out: [{ start, end, open }] in seconds
export function mouthOf({ visemes = [], vtimes = [], vdurations = [] }, from) {
  return visemes.map((name, i) => {
    const start = from + vtimes[i] / 1000;
    return { start, end: start + vdurations[i] / 1000, open: OPEN[name] ?? 0.3 };
  });
}
