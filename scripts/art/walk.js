// Stickman: one walk in many poses, like the study of a movement. Ink on paper, the last pose in full.
import { grain, sheet } from './paper.js';

export const size = [1, 1];
export async function draw(width, height) {
  const [canvas, pen] = sheet(width, height);
  pen.fillStyle = '#f2efe8';
  pen.fillRect(0, 0, width, height);
  pen.scale(width / 1000, height / 1000);
  pen.lineCap = pen.lineJoin = 'round';
  const GROUND = 742;
  pen.strokeStyle = 'rgba(24,22,20,.9)';
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(70, GROUND);
  pen.lineTo(930, GROUND);
  pen.stroke();
  const POSES = 13;
  const [thigh, shin, back, arm, fore] = [112, 116, 168, 84, 82];
  const end = ([x, y], angle, length) => [x + Math.sin(angle) * length, y + Math.cos(angle) * length];
  for (let i = 0; i < POSES; i++) {
    const last = i === POSES - 1;
    const phase = (i / 6) * Math.PI + 0.55;
    const legs = [0, Math.PI].map((shift) => {
      const swing = 0.52 * Math.sin(phase + shift);
      const bend = 0.12 + 0.85 * Math.max(0, Math.cos(phase + shift)) ** 1.5;
      const knee = end([0, 0], swing, thigh);
      return [[0, 0], knee, end(knee, swing - bend, shin)];
    });
    const low = Math.max(...legs.map((leg) => leg[2][1]));
    const hip = [170 + i * 54, GROUND - low - 3];
    const neck = end(hip, Math.PI - 0.09, back);
    const arms = [0, Math.PI].map((shift) => {
      const swing = -0.5 * Math.sin(phase + shift);
      const elbow = end([neck[0], neck[1] + 14], swing, arm);
      return [[neck[0], neck[1] + 14], elbow, end(elbow, swing + 0.42, fore)];
    });
    const ink = last ? 1 : 0.1 + 0.4 * (i / POSES) ** 1.6;
    pen.strokeStyle = last ? '#181614' : `rgba(24,22,20,${ink})`;
    pen.lineWidth = last ? 9 : 4;
    const path = (points) => {
      pen.beginPath();
      points.forEach(([x, y], k) => (k ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      pen.stroke();
    };
    legs.forEach((leg) => path(leg.map(([x, y]) => [x + hip[0], y + hip[1]])));
    arms.forEach(path);
    path([hip, neck]);
    pen.beginPath();
    pen.arc(neck[0] + 6, neck[1] - 42, 38, 0, 7);
    pen.stroke();
  }
  // The path of the head, the way an animator draws it.
  pen.strokeStyle = '#d8432b';
  pen.fillStyle = '#d8432b';
  pen.lineWidth = 3;
  for (let i = 0; i < POSES; i++) {
    const phase = (i / 6) * Math.PI + 0.55;
    pen.beginPath();
    pen.arc(170 + i * 54 + 22, 268 + 9 * Math.cos(phase * 2), i === POSES - 1 ? 7 : 4, 0, 7);
    pen.fill();
  }
  pen.beginPath();
  for (let x = 0; x <= 12; x += 0.1) {
    const phase = (x / 6) * Math.PI + 0.55;
    pen.lineTo(170 + x * 54 + 22, 268 + 9 * Math.cos(phase * 2));
  }
  pen.stroke();
  pen.setTransform(1, 0, 0, 1, 0, 0);
  grain(pen, { width, height }, { fine: 8, soft: 7 });
  return canvas;
}
