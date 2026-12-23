# rain.py: a street lamp, a bench and a cat
import numpy as np

rng = np.random.default_rng(4)
GROUND = 118                 # the row where the street starts
LAMP = (84, 40)              # column and row of the light
WARM = (1.0, 0.72, 0.34)

# 260 drops: start column, start row, speed
drops = rng.random((260, 3)) * (175, 162, 1)
speed = 95 + drops[:, 2] * 60
noise = rng.random((162, 135))
rooms = rng.random((40, 40))


def wind(t):
    return 9 + 5 * np.sin(t * 0.7) + 2 * np.sin(t * 1.9)


def sky(p):
    k = p.Y[..., None] / GROUND
    night = np.array((0.07, 0.10, 0.30)) * (1 - k)
    glow = np.array((0.24, 0.24, 0.50)) * k
    p.paint(p.Y >= 0, night + glow, ' ..:', noise * k[..., 0])


def houses(p, t):
    tops = (62, 48, 70, 55, 66, 44, 60)
    for i, top in enumerate(tops):
        x = i * 21 - 6
        wall = (p.X >= x) & (p.X < x + 19) & (p.Y > top)
        p.paint(wall, (0.17, 0.18, 0.34), ':;', noise)
        for r in range(top + 5, GROUND - 6, 9):
            for c in range(x + 3, x + 16, 6):
                v = rooms[r % 40, c % 40]
                on = v > 0.62 and np.sin(t * 0.4 + v * 90) > -0.9
                w = (abs(p.X - c - 1) < 2) & (abs(p.Y - r) < 2.6)
                glass = (1, 0.74, 0.36) if on else (0.22, 0.25, 0.43)
                p.paint(w, glass, '#')


def street(p):
    p.paint(p.Y >= GROUND, (0.15, 0.17, 0.31), '-=_.', noise)
    p.paint(p.Y.astype(int) == GROUND, (0.32, 0.33, 0.44), '=')


def lamp(p, t):
    x, y = LAMP
    down = p.Y - y
    cone = np.clip(1 - abs(p.X - x) / (6 + down * 0.42 + 0.01), 0, 1)
    cone *= (down > 0) * np.clip(1.15 - down / 105, 0, 1)
    flick = 1 - 0.12 * (np.sin(t * 31) * np.sin(t * 7.3) > 0.7)
    p.light(cone ** 0.7 * 0.85 * flick, WARM)
    ball = np.exp(-np.hypot(p.X - x, p.Y - y) / 9)
    p.light(ball * 0.9 * flick, WARM)
    post = (abs(p.X - 108) < 1.6) & (p.Y > 31) & (p.Y < GROUND + 2)
    p.paint(post, (0.30, 0.33, 0.45), 'H')
    arm = (abs(p.Y - 31) < 1.2) & (p.X > x - 2) & (p.X < 110)
    p.paint(arm, (0.30, 0.33, 0.45), '=')
    head = (abs(p.X - x) < 7) & (abs(p.Y - 34.5) < 2.6)
    p.paint(head, (0.36, 0.38, 0.5), '#')
    bulb = (abs(p.X - x) < 5) & (abs(p.Y - 38.5) < 1.6)
    p.paint(bulb, (1, 0.95, 0.7), '@')


def bench(p):
    wood, iron = (0.62, 0.36, 0.20), (0.25, 0.27, 0.36)
    for y in (94, 98, 104):
        board = (p.X > 40) & (p.X < 98) & (abs(p.Y - y) < 1.4)
        p.paint(board, wood, '=')
    for x in (46, 92):
        leg = (abs(p.X - x) < 1.3) & (p.Y > 92) & (p.Y < GROUND + 1)
        p.paint(leg, iron, '|')


def cat(p, t):
    fur, x, y = (0.92, 0.55, 0.22), 60, 92
    body = ((p.X - x) / 6.5) ** 2 + ((p.Y - y - 3) / 8.5) ** 2 < 1
    face = ((p.X - x) / 5.5) ** 2 + ((p.Y - y + 9) / 4.6) ** 2 < 1
    p.paint(body, fur, '%')
    p.paint(face, fur, '#')
    for s in (-1, 1):
        ear = (abs(p.X - x - s * 3.8) < (p.Y - y + 16) * 0.6)
        p.paint(ear & (p.Y > y - 16) & (p.Y < y - 11), fur, 'A')
    blink = t % 3.4 < 0.15
    eyes = np.array([x - 2, x + 2])
    lid = '-' if blink else 'o'
    p.put(eyes, np.full(2, y - 9), lid, (0.1, 0.1, 0.1))
    p.put(np.array([x]), np.array([y - 7]), 'v', (0.4, 0.1, 0.15))
    k = np.linspace(0, 1, 26)    # the tail
    swing = np.sin(t * 2.2 - k * 2.5) * 5 * k
    for w in (0, 1, 2):
        p.put(x - 6 - k * 9 + swing + w, y + 10 + k * 12, '%', fur)


def umbrella(p, t):
    x, y = 64, 70 + 0.6 * np.sin(t * 1.4)
    dome = ((p.X - x) / 23) ** 2 + ((p.Y - y) / 14) ** 2 < 1
    wide = 0.205 * (1 + (y - p.Y) * 0.02)
    ribs = np.abs(np.sin((p.X - x) * wide))
    red = np.array((0.95, 0.20, 0.20)) * (0.55 + 0.45 * ribs[..., None])
    p.paint(dome & (p.Y < y), red, '@%#', ribs)
    stick = (abs(p.X - x - 4) < 0.8) & (p.Y >= y) & (p.Y < 104)
    p.paint(stick, (0.5, 0.5, 0.6), '|')


def under_cover(x, y):
    return (np.abs(x - 64) < 22) & (y > 58) & (y < GROUND)


def rain(p, t):
    w = wind(t)
    y = (drops[:, 1] + t * speed) % 150
    x = drops[:, 0] - w * y / 40
    near = np.clip(1.2 - np.abs(x - LAMP[0]) / 34, 0.25, 1)
    dry = under_cover(x, y) | (y > GROUND + drops[:, 2] * 40)
    for i in np.flatnonzero(~dry):
        c = np.array((0.55, 0.68, 1.0)) * near[i]
        for k in range(3):
            mark = '/' if w > 11 else '|'
            at = x[i:i + 1] + k * w / 40, y[i:i + 1] - k
            p.put(*at, mark, c * (1 - k * 0.25))


def mirror(p, t):
    rows = np.arange(GROUND + 2, 162)
    for r in rows:
        d = r - GROUND
        src = int(GROUND - d * 2.1 + np.sin(r * 1.3 + t * 5) * 1.5)
        sway = np.sin(r * 0.8 + t * 3) * (0.5 + d * 0.05)
        shift = int(np.round(sway))
        if src > 0:
            seen = np.roll(p.rgb[src], shift, 0)
            p.rgb[r] = p.rgb[r] * 0.6 + seen * 0.42


def splashes(p, t):
    for i in range(46):
        life = (t * 2.4 + i * 0.37) % 1
        turn = int(t * 2.4 + i * 0.37)
        x = np.random.default_rng(turn * 99 + i).random() * 135
        y = GROUND + 2 + (i * 7) % 40
        mark = '.' if life < 0.25 else 'o' if life < 0.55 else '-'
        two = np.array([x - life * 2, x + life * 2])
        p.put(two, np.array([y, y]), mark, (0.6, 0.72, 1.0))


def draw(p, t):
    sky(p)
    houses(p, t)
    street(p)
    lamp(p, t)
    bench(p)
    cat(p, t)
    umbrella(p, t)
    mirror(p, t)
    splashes(p, t)
    rain(p, t)


def status(t):
    return f'drops {len(drops)}  wind {wind(t):+.1f}  cat dry'
