// The parts of an app: windows, lists, code, counters, a big cursor. All of them are drawn here, so no real app is copied.
// 0,0 is the middle of the picture. x and y place the middle of a part. w and h are its size in pixels of a 1080 by 1920 picture.
import { clamp, lerp } from '/core/runtime/motion.js';
import { outCubic, outExpo } from '/lib/film.js';

const SANS = 'Figtree';
const MONO = '"JetBrains Mono"';
const TONES = { red: '#FF7B72', green: '#5FD49A', yellow: '#F5C451', blue: '#6FA8FF', grey: '#8C9099', white: '#F2F3F5', orange: '#FF9D5C' };

// Line icons in a box of 24 by 24
const ICONS = {
  photo: 'M4 5H20V19H4ZM4 16L9 11L13 15L16 12L20 16M15.5 9.2A1.3 1.3 0 1 1 15.4 9.2',
  video: 'M3 6H15V18H3ZM15 10.5L21 7V17L15 13.5',
  chat: 'M4 5H20V16H11L7 20V16H4Z',
  bin: 'M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16',
  app: 'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  lock: 'M6 11H18V20H6ZM8.5 11V8A3.5 3.5 0 0 1 15.5 8V11',
  unlock: 'M6 11H18V20H6ZM8.5 11V7A3.5 3.5 0 0 1 15 5.6',
  user: 'M12 12A4 4 0 1 0 12 4A4 4 0 0 0 12 12ZM4 20.5C5 16.5 8 15 12 15S19 16.5 20 20.5',
  bolt: 'M13 3L5 14H11L10 21L19 9H13Z',
  check: 'M4 12.5L9.5 18L20 6.5',
  cross: 'M6 6L18 18M18 6L6 18',
  file: 'M6 3H14L19 8V21H6ZM14 3V8H19',
  clock: 'M12 21A9 9 0 1 0 12 3A9 9 0 0 0 12 21ZM12 7V12L15.5 14',
  search: 'M10.5 17A6.5 6.5 0 1 0 10.5 4A6.5 6.5 0 0 0 10.5 17ZM15.5 15.5L21 21',
  heart: 'M12 20C4 14.5 3 10.5 4.5 7.5C6.3 4.4 10.3 4.8 12 8C13.7 4.8 17.7 4.4 19.5 7.5C21 10.5 20 14.5 12 20Z',
  music: 'M9 18V5L19 3V16M9 18A2.5 2.5 0 1 1 6.5 15.5A2.5 2.5 0 0 1 9 18ZM19 16A2.5 2.5 0 1 1 16.5 13.5A2.5 2.5 0 0 1 19 16Z',
};

const tone = (name, fallback = '#F2F3F5') => TONES[name] ?? name ?? fallback;

function icon(g, name, x, y, size, colour) {
  if (!ICONS[name]) return;
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.strokeStyle = colour;
  g.lineWidth = 1.9;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(ICONS[name]));
  g.restore();
}

function panel(g, look, w, h, r = 28) {
  g.save();
  g.shadowColor = look.light ? 'rgba(20,20,40,.16)' : 'rgba(0,0,0,.55)';
  g.shadowBlur = 60;
  g.shadowOffsetY = 26;
  g.fillStyle = look.light ? '#FFFFFF' : '#1A1B1E';
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, r);
  g.fill();
  g.restore();
  g.strokeStyle = look.light ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.11)';
  g.lineWidth = 2;
  g.stroke();
}

// A part arrives from 60 pixels below and a little smaller, and settles in half a second
function arrive(g, age) {
  const p = outExpo(age / 0.55);
  g.translate(0, lerp(60, 0, p));
  g.scale(lerp(0.94, 1, p), lerp(0.94, 1, p));
}

const inkOf = (look) => (look.light ? '#17171A' : '#F2F3F5');

export const PARTS = {
  // A window with rows. on = 3 marks row 3. gone = 4 names the row that leaves, and less goes from 0 to 1 while it leaves
  window: {
    start: { w: 860, h: 720, title: '', rows: [], on: 0, gone: 0, less: 0 },
    draw({ g, stage, state, look }) {
      arrive(g, state.age);
      const { w, h } = state;
      panel(g, look, w, h);
      const top = -h / 2;
      ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(-w / 2 + 44 + i * 34, top + 44, 10, 0, 7);
        g.fill();
      });
      if (state.title) stage.drawText(state.title, 0, top + 46, { size: 30, family: SANS, weight: 600, color: '#8C9099', align: 'center', baseline: 'middle', role: 'label' });
      g.fillStyle = look.light ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.08)';
      g.fillRect(-w / 2, top + 88, w, 2);
      const room = (h - 88 - 40) / Math.max(1, state.rows.length);
      state.rows.forEach((row, i) => {
        const p = outExpo((state.age - 0.18 - i * 0.07) / 0.5);
        if (p <= 0) return;
        const lost = state.gone === i + 1 ? outCubic(state.less) : 0;
        const y = top + 88 + 20 + room * (i + 0.5);
        const marked = clamp(1 - Math.abs(state.on - (i + 1)) * 2.2);
        g.save();
        g.globalAlpha *= p * (1 - lost);
        g.translate(lerp(46, 0, p) + lost * -160, 0);
        if (marked > 0) {
          g.fillStyle = look.blue;
          g.globalAlpha *= 0.32 * marked;
          g.beginPath();
          g.roundRect(-w / 2 + 18, y - room / 2 + 5, w - 36, room - 10, 18);
          g.fill();
          g.globalAlpha /= 0.32 * marked;
        }
        icon(g, row.icon, -w / 2 + 78, y, 54, tone(row.tone, inkOf(look)));
        stage.drawText(row.text, -w / 2 + 128, y, { size: 44, family: SANS, weight: 600, color: inkOf(look), baseline: 'middle', role: 'row' });
        if (row.note)
          stage.drawText(row.note, w / 2 - 44, y, { size: 38, family: MONO, weight: 500, color: tone(row.tone, '#8C9099'), align: 'right', baseline: 'middle', role: 'row' });
        g.restore();
      });
    },
  },
  // Code or a terminal. The letters come at an even speed. mark = 2 lights line 2
  code: {
    start: { w: 900, h: 420, lines: [], mark: 0, text_size: 32 },
    draw({ g, stage, state, look, t }) {
      arrive(g, state.age);
      const { w, h, lines } = state;
      panel(g, { ...look, light: false }, w, h, 24);
      const size = state.text_size;
      const lead = Math.min(size * 1.62, (h - 60) / lines.length);
      const all = lines.reduce((n, l) => n + l.length, 0);
      let left = state.draw * all;
      lines.forEach((line, i) => {
        const y = -h / 2 + 34 + lead * (i + 0.5);
        const on = clamp(1 - Math.abs(state.mark - (i + 1)) * 2);
        if (on > 0) {
          g.fillStyle = `rgba(79,139,255,${0.22 * on})`;
          g.fillRect(-w / 2 + 2, y - lead / 2, w - 4, lead);
          g.fillStyle = look.edge;
          g.fillRect(-w / 2 + 2, y - lead / 2, 6, lead);
        }
        stage.drawText(String(i + 1), -w / 2 + 58, y, { size: size * 0.8, family: MONO, weight: 500, color: '#5A5E68', align: 'right', baseline: 'middle', decorative: true });
        const shown = line.slice(0, Math.max(0, Math.floor(left)));
        const writing = left > 0 && left < line.length;
        left -= line.length;
        // Three colours are enough: words of the language, text in quotes, and the rest
        let x = -w / 2 + 84;
        for (const piece of shown.split(
          /("[^"]*"?|'[^']*'?|#.*$|\b(?:const|let|if|else|for|in|of|return|function|def|while|import|from|await|async|new|and|or|not)\b|\b\d+(?:\.\d+)?\b)/,
        )) {
          if (!piece) continue;
          const colour = /^["']/.test(piece)
            ? TONES.green
            : piece.startsWith('#')
              ? TONES.grey
              : /^\d/.test(piece)
                ? TONES.orange
                : /^[a-z]+$/.test(piece) && /^(const|let|if|else|for|in|of|return|function|def|while|import|from|await|async|new|and|or|not)$/.test(piece)
                  ? '#C792EA'
                  : '#E3E6EC';
          g.font = `500 ${size}px ${MONO}`;
          const wide = g.measureText(piece).width;
          stage.drawText(piece, x, y, { size, family: MONO, weight: 500, color: colour, baseline: 'middle', role: 'code' });
          x += wide;
        }
        if (writing && Math.floor(t * 2.6) % 2 === 0) {
          g.fillStyle = look.edge;
          g.fillRect(x + 4, y - size * 0.55, 4, size * 1.1);
        }
      });
    },
  },
  // A number that counts, and a bar that fills when "of" is given
  counter: {
    start: { value: 0, before: '', after: '', label: '', w: 760, size: 1, tone: 'white', digits: 0, of: 0 },
    draw({ g, stage, state, look }) {
      const p = outExpo(state.age / 0.5);
      g.translate(0, lerp(40, 0, p));
      const colour = state.tone === 'white' ? inkOf(look) : tone(state.tone);
      const text = state.before + state.value.toLocaleString('en-US', { minimumFractionDigits: state.digits, maximumFractionDigits: state.digits }) + state.after;
      stage.drawText(text, 0, 0, { size: 170, family: SANS, weight: 800, color: colour, align: 'center', baseline: 'middle', maxWidth: 940, role: 'number' });
      if (state.label) stage.drawText(state.label, 0, 122, { size: 42, family: SANS, weight: 600, color: '#9A9EA8', align: 'center', baseline: 'middle', role: 'label' });
      if (state.of > 0) {
        const { w } = state;
        g.fillStyle = look.light ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.12)';
        g.beginPath();
        g.roundRect(-w / 2, 180, w, 30, 15);
        g.fill();
        g.fillStyle = colour;
        g.beginPath();
        g.roundRect(-w / 2, 180, Math.max(30, w * clamp(state.value / state.of)), 30, 15);
        g.fill();
      }
    },
  },
  // The cursor is five times as large as a real one. press = 1 pushes it down
  cursor: {
    start: { size: 1, press: 0 },
    draw({ g, state, look }) {
      const down = Math.sin(clamp(state.press) * Math.PI);
      if (down > 0.01) {
        g.strokeStyle = look.edge;
        g.globalAlpha *= 1 - state.press * 0.8;
        g.lineWidth = 6;
        g.beginPath();
        g.arc(0, 0, 20 + 90 * state.press, 0, 7);
        g.stroke();
        g.globalAlpha /= 1 - state.press * 0.8;
      }
      const s = 5.2 * (1 - 0.14 * down);
      g.scale(s, s);
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = 24;
      g.shadowOffsetY = 10;
      const arrow = new Path2D('M0 0V19.5L5.2 14.9L8.6 22.4L12 20.9L8.7 13.6L15.4 13.2Z');
      g.fillStyle = '#FFFFFF';
      g.fill(arrow);
      g.shadowColor = 'transparent';
      g.strokeStyle = '#101011';
      g.lineWidth = 1.2;
      g.lineJoin = 'round';
      g.stroke(arrow);
    },
  },
  // An empty screen. glow = 1 lights the edge that the cursor touches: side = "left" or "right"
  screen: {
    start: { w: 440, h: 760, tone: '#1A2740', glow: 0, side: 'right', label: '' },
    draw({ g, stage, state, look, t }) {
      arrive(g, state.age);
      const { w, h } = state;
      g.save();
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 22);
      const paint = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      paint.addColorStop(0, state.tone);
      paint.addColorStop(1, '#0C1220');
      g.fillStyle = paint;
      g.fill();
      g.clip();
      if (state.glow > 0) {
        const edge = (state.side === 'right' ? 1 : -1) * (w / 2);
        ['#FF5F6D', '#FFC371', '#8BE36B', '#4FD1FF', '#8C7BFF'].forEach((c, i) => {
          g.strokeStyle = c;
          g.globalAlpha = state.alpha * state.glow;
          g.lineWidth = 9;
          g.beginPath();
          for (let y = -h / 2; y <= h / 2; y += 8) {
            const near = Math.exp(-(((y - (state.touch ?? 0)) / 110) ** 2));
            const x = edge - Math.sign(edge) * (6 + i * 9 * (1 - near * 0.8) + 6 * Math.sin(y / 60 + t * 3 + i));
            g[y === -h / 2 ? 'moveTo' : 'lineTo'](x, y);
          }
          g.stroke();
        });
      }
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,.16)';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 22);
      g.stroke();
      if (state.label) stage.drawText(state.label, 0, h / 2 + 46, { size: 38, family: SANS, weight: 600, color: '#9A9EA8', align: 'center', baseline: 'middle', role: 'label' });
    },
  },
  // A small card with an icon and one or two lines
  card: {
    start: { w: 400, h: 220, icon: 'check', text: '', note: '', tone: 'blue' },
    draw({ g, stage, state, look }) {
      arrive(g, state.age);
      const { w, h } = state;
      panel(g, look, w, h);
      icon(g, state.icon, 0, -h * 0.17, h * 0.34, tone(state.tone));
      stage.drawText(state.text, 0, h * 0.2, { size: 42, family: SANS, weight: 800, color: inkOf(look), align: 'center', baseline: 'middle', maxWidth: w - 40, role: 'row' });
      if (state.note)
        stage.drawText(state.note, 0, h * 0.38, { size: 30, family: SANS, weight: 600, color: '#9A9EA8', align: 'center', baseline: 'middle', maxWidth: w - 40, role: 'row' });
    },
  },
  button: {
    start: { w: 460, h: 118, text: 'OK', press: 0, tone: '' },
    draw({ g, stage, state, look }) {
      arrive(g, state.age);
      const s = 1 - 0.06 * Math.sin(clamp(state.press) * Math.PI);
      g.scale(s, s);
      g.fillStyle = state.tone ? tone(state.tone) : look.blue;
      g.beginPath();
      g.roundRect(-state.w / 2, -state.h / 2, state.w, state.h, state.h / 2);
      g.fill();
      stage.drawText(state.text, 0, 2, { size: 48, family: SANS, weight: 800, color: '#FFFFFF', align: 'center', baseline: 'middle', role: 'row' });
    },
  },
};
