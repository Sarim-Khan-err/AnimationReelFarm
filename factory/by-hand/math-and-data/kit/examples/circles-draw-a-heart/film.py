"""Circles on circles draw a heart, exactly.

The usual formula of a heart is  x = 16 sin(t)^3,  y = 13 cos t - 5 cos 2t - 2 cos 3t - cos 4t.
Written as one arrow in the plane it is a sum of eight turning arrows and no more:
    z(t) = 12.5i e^-it - 3i e^-3it - 2.5i e^2it - 2.5i e^-2it + i e^3it + 0.5i e^it - 0.5i e^4it - 0.5i e^-4it
So the eight circles below give the real heart, not something close to it.
"""

from reel import *

HEART = [(-1, 12.5j), (-3, -3j), (2, -2.5j), (-2, -2.5j), (3, 1j), (1, 0.5j), (4, -0.5j), (-4, -0.5j)]
SCALE = 0.225  # units of the picture for one unit of the formula

def cat():
    """The outline of a cat's head: an ellipse, with a pointed ear on each side."""
    round_the_head = [90 - d for d in range(0, 360, 4)]
    line = []
    for a in round_the_head:
        a = (a + 180) % 360 - 180
        side = 1 if abs(a) < 90 else -1
        from_top = 90 - a if side > 0 else (a - 90 if a > 0 else 999)
        if from_top == 40:
            line.append((side * 8.0, 12.2))
        if not 20 < from_top < 60:
            line.append((10 * np.cos(np.radians(a)), 8.6 * np.sin(np.radians(a)) - 0.6))
    return line


def circles_of(corners, count):
    """The circles for any closed line: the Fourier series of the points on it."""
    points = np.array([complex(x, y) for x, y in corners])
    loop = np.append(points, points[0])
    steps = np.append(0, np.cumsum(np.abs(np.diff(loop))))
    even = np.linspace(0, steps[-1], 1024, endpoint=False)
    line = np.interp(even, steps, loop.real) + 1j * np.interp(even, steps, loop.imag)
    parts = np.fft.fft(line) / 1024
    speeds = np.fft.fftfreq(1024, 1 / 1024).astype(int)
    order = np.argsort(-np.abs(parts))
    return [(int(speeds[i]), parts[i]) for i in order if speeds[i] != 0][:count]


class Chain(VGroup):
    """The circles, one on the edge of the other, at a moment t of the turn (0 to 1), and the line that the last tip leaves."""

    def __init__(self, circles, scale=SCALE, middle=MIDDLE):
        super().__init__()
        self.circles, self.size, self.middle = circles, scale, middle
        self.t = ValueTracker(0)
        self.shown = ValueTracker(len(circles))  # how many circles are there
        self.since = ValueTracker(0)  # where the drawn line starts
        self.light = ValueTracker(1)  # 0 hides the circles and leaves the line
        self.ink = ValueTracker(1)  # 0 hides the line
        self.add_updater(lambda m: m.build())
        self.build()

    def tips(self, t):
        z, tips = 0, [0]
        for k, (speed, c) in enumerate(self.circles):
            share = np.clip(self.shown.get_value() - k, 0, 1)
            z += share * c * np.exp(2j * np.pi * speed * t)
            tips.append(z)
        return [self.middle + self.size * np.array([p.real, p.imag, 0]) for p in tips]

    def line(self, start, stop, colour=YELLOW_KEY, width=7):
        steps = max(2, int(900 * (stop - start)))
        points = [self.tips(t)[-1] for t in np.linspace(start, stop, steps)]
        return VMobject(stroke_color=colour, stroke_width=width).set_points_as_corners(points)

    def build(self):
        self.submobjects = []
        t = self.t.get_value()
        light = self.light.get_value()
        if self.ink.get_value() > 0 and t - self.since.get_value() > 0.002:
            start = max(self.since.get_value(), t - 1)
            drawn = glow(self.line(start, t), 7, YELLOW_KEY)
            for line in drawn.family_members_with_points():
                line.set_stroke(opacity=line.get_stroke_opacity() * self.ink.get_value())
            self.add(drawn)
        if light > 0:
            tips = self.tips(t)
            for k, (speed, c) in enumerate(self.circles):
                share = np.clip(self.shown.get_value() - k, 0, 1)
                r = abs(c) * self.size * share
                if r < 0.012:
                    continue
                fade = light * (0.95 if len(self.circles) < 20 else 0.55)
                self.add(Circle(r, color=BLUE_LINE, stroke_width=4 if k < 3 else 3, stroke_opacity=fade * share).move_to(tips[k]))
                self.add(Line(tips[k], tips[k + 1], color=INK, stroke_width=3.5, stroke_opacity=fade * share))
            self.add(Dot(tips[-1], radius=0.085, color=INK, fill_opacity=light))
        return self


class Film(Reel):
    def construct(self):
        # One turn draws the whole heart. t goes on counting, so nothing jumps
        chain = Chain(HEART)
        self.add(chain)

        with self.part(0):  # the answer first, and fast
            chain.since.set_value(0)
            self.play(chain.t.animate.set_value(1), run_time=2.0, rate_func=smooth)

        with self.part(1):
            self.play(chain.shown.animate.set_value(1), chain.ink.animate.set_value(0), run_time=0.8)
            self.remove_line(chain)
            self.play(chain.t.animate.increment_value(1), run_time=self.left(), rate_func=linear)

        with self.part(2):
            self.play(chain.shown.animate(rate_func=smooth).set_value(2), chain.t.animate(rate_func=linear).increment_value(0.7), run_time=self.left())

        with self.part(3):
            self.play(chain.shown.animate(rate_func=linear).set_value(8), chain.t.animate(rate_func=linear).increment_value(0.9), run_time=self.left())

        with self.part(4):  # the eight circles side by side, each at its own speed
            row = self.speeds()
            self.play(FadeIn(row, shift=UP * 0.2, run_time=0.6), chain.t.animate(rate_func=linear, run_time=self.left(0.96)).increment_value(0.7))

        with self.part(5):  # the tip draws the heart, once round
            self.play(FadeOut(row), run_time=0.3)
            at = chain.t.get_value()
            chain.since.set_value(at)
            chain.ink.set_value(1)
            self.play(chain.t.animate.increment_value(1), run_time=self.left(0.97), rate_func=linear)

        with self.part(6):
            heart = chain.line(at, at + 1).set_fill(RED_LINE, opacity=0).set_stroke(YELLOW_KEY, 7)
            self.play(chain.light.animate.set_value(0), run_time=0.5)
            self.add(heart)
            self.play(heart.animate.set_fill(RED_LINE, opacity=0.85), run_time=0.7)

        with self.part(7):
            head = Chain(circles_of(cat(), 60), scale=0.31)
            head.light.set_value(0)
            chain.clear_updaters()
            self.play(FadeOut(chain), FadeOut(heart, scale=0.6), run_time=0.4)
            self.add(head)
            self.play(head.light.animate(run_time=0.4).set_value(1), head.t.animate(run_time=self.left(0.97), rate_func=linear).set_value(1))

        with self.part(8):
            face = self.face()
            law = formula("z(t) = sum_n c_n e^(2 pi i n t)", 76).move_to(DOWN * 2.7)
            self.play(head.light.animate.set_value(0), Create(face), Write(law), run_time=1.4)

    def remove_line(self, chain):
        chain.since.set_value(1e9)

    def speeds(self):
        row = VGroup()
        for k, (speed, _) in enumerate(HEART):
            ring = Circle(0.3, color=BLUE_LINE, stroke_width=3)
            hand = Line(ORIGIN, UP * 0.3, color=INK, stroke_width=4)
            hand.add_updater(lambda m, dt, s=speed: m.rotate(TAU * s * dt * 0.42, about_point=m.get_start()))
            name = words(f"{abs(speed)}×", 48, YELLOW_KEY)
            cell = VGroup(ring, hand, name)
            name.next_to(ring, DOWN, buff=0.14)
            row.add(cell)
        for k, cell in enumerate(row):
            cell.move_to([(k - 3.5) * 1.0, -2.6, 0])
        return row

    def face(self):
        def at(x, y):
            return MIDDLE + 0.31 * np.array([x, y, 0])

        lines = VGroup(
            Arc(0.32, PI * 0.1, PI * 0.8).move_to(at(-4, 0)), Arc(0.32, PI * 0.1, PI * 0.8).move_to(at(4, 0)),
            Line(at(-0.7, -3), at(0.7, -3)), Line(at(0, -3), at(0, -4.2)),
            Arc(0.25, PI, PI).move_to(at(-0.8, -4.7)), Arc(0.25, PI, PI).move_to(at(0.8, -4.7)),
            *[Line(at(s * 5, -3 - d), at(s * 12, -2.4 - 1.8 * d)) for s in (-1, 1) for d in (0, 1)],
        )
        return lines.set_stroke(INK, 5)
