"""A vertical Manim film with captions that follow the voice.

    from reel import *

    class Film(Reel):
        def construct(self):
            with self.part(0):              # scene 0 of film.json: its seconds come from the voice
                self.play(Create(circle))   # what is left of the scene is waited for at the end of the block

Units: the picture is 9 wide and 16 high, 0,0 is the middle, 1 unit is 120 pixels.
Draw between y = -2.6 and y = 5.9. The captions are at y = -4, and an app covers what is lower than y = -5.
"""

import json
import os
import re
from contextlib import contextmanager
from pathlib import Path

from manim import *

GROUND = "#15171C"
GRAY = "#333333"  # the lighter ground that many vertical math clips use
INK = "#FFFFFF"
BLUE_LINE = "#58C4DD"
MINT = "#5FF0D0"
YELLOW_KEY = "#FFD35C"
RED_LINE = "#FC6255"
QUIET = "#7D8694"
MIDDLE = UP * 1.8  # the middle of the drawing, above the captions
LETTER = "New Computer Modern"  # comes with Typst, so there is nothing to install

DRAFT = bool(os.environ.get("DRAFT"))  # half the size and half the frames, to look at the film quickly
config.pixel_width, config.pixel_height = (540, 960) if DRAFT else (1080, 1920)
config.frame_rate = 15 if DRAFT else 30
config.frame_width, config.frame_height = 9, 16
config.background_color = GROUND

PROJECT = Path(os.environ.get("PROJECT", "."))


def _safe(text):
    return re.sub(r"([\\#$*_@<>\[\]`~=/])", r"\\\1", text)


def words(text, size=60, colour=INK, font=LETTER):
    """Text in the letters of a printed formula. size is in pixels of the finished video."""
    safe = _safe(text)
    made = Typst(f'#set text(font: "{font}")\n{safe}', color=ManimColor(colour))
    return made.scale(size / PIXELS_OF_48)


def formula(code, size=70, colour=INK):
    """A formula in Typst: frac(a, b), sum_(n=1)^N, e^(i t), sqrt(x), pi. No LaTeX needed."""
    return MathTypst(code, color=ManimColor(colour)).scale(size / PIXELS_OF_48)


def glow(line, width=6, colour=None, reach=16, power=0.026):
    """The line with a soft light around it: the same line, wider and wider and almost clear."""
    colour = colour or line.get_stroke_color()
    core = line.copy().set_stroke(colour, width).set_cap_style(CapStyleType.ROUND)
    core.joint_type = LineJointType.ROUND
    halo = VGroup(*[core.copy().set_fill(opacity=0).set_stroke(colour, width * (1 + 0.45 * k), opacity=power) for k in range(reach, 0, -1)])
    return VGroup(halo, core)


# Manim draws a Typst text of size 48 with letters of 60 pixels (measured: its capital H is 41 pixels high)
PIXELS_OF_48 = 60


class Reel(MovingCameraScene):
    """Reads film.json and voice/timing.json of the project, and draws the captions over everything."""

    caption_size = 78
    caption_y = -4.1
    most_words = 8

    def setup(self):
        super().setup()
        self.timing = json.loads((PROJECT / "voice/timing.json").read_text())
        self.parts = self.timing["scenes"]
        self.end = self.timing["duration"]
        self._cards = [card for i in range(len(self.parts)) for card in self._make_cards(i)]
        for one, two in zip(self._cards, self._cards[1:]):
            one["end"] = two["start"]
        if self._cards:
            self._cards[-1]["end"] = self.end + 1
        layer = VGroup()
        layer.set_z_index(100)
        layer.add_updater(self._show_card)
        self._layer = layer
        self.add(layer)

    def get_moving_and_static_mobjects(self, animations):
        # Manim lists the parts of everything once for each play(). Things that build themselves again in every frame
        # would leave their first parts in the picture. So nothing counts as still, and the parts are looked up each time
        return list(self.mobjects), []

    # The time of the film in seconds
    @property
    def now(self):
        return self.renderer.time

    def until(self, second):
        """Waits until that second of the film. Things with an updater go on moving."""
        left = second - self.now
        if left > 1 / config.frame_rate:
            self.wait(left, frozen_frame=False)

    def left(self, share=1.0):
        """The seconds that are left in this part. run_time=self.left(0.6) takes 60 % of them."""
        return max(0.2, (self._stop - self.now) * share)

    @contextmanager
    def part(self, i):
        start = self.parts[i]["start"] if i else 0
        self.until(start)
        self._stop = self.parts[i + 1]["start"] if i + 1 < len(self.parts) else self.end
        yield self.parts[i]
        if self.now > self._stop + 0.15:
            print(f"Part {i} is {self.now - self._stop:.1f} seconds too long for its words")
        self.until(self._stop)

    def second_of(self, i, word):
        """When a word of part i is said: self.until(self.second_of(2, "tip"))"""
        for w in self.parts[i]["words"]:
            if w["text"].strip(".,;:!?").lower() == word.lower():
                return w["start"]
        raise ValueError(f"{word} is not in part {i}")

    def _make_cards(self, i):
        cards, card = [], []
        spoken = self.parts[i]["words"]
        for k, w in enumerate(spoken):
            card.append(w)
            rest = len(spoken) - k - 1
            if re.search(r"[.!?]$", w["text"]) or (len(card) >= self.most_words and rest >= 2):
                cards.append(card)
                card = []
        if card:
            cards.append(card)
        # Two short sentences share one card, each on its own line
        k = 0
        while k + 1 < len(cards):
            if all(len(c) <= 5 and re.search(r"[.!?]$", c[-1]["text"]) for c in cards[k : k + 2]) and len(cards[k] + cards[k + 1]) <= self.most_words:
                cards[k : k + 2] = [cards[k] + cards[k + 1]]
            else:
                k += 1
        return [{"start": c[0]["start"] - 0.08, "end": c[-1]["end"], "picture": self._set_card(c)} for c in cards]

    def _set_card(self, card):
        # Two lines of about the same length, the key words in yellow
        def width(some):
            return sum(len(w["text"]) + 1 for w in some)

        def line(some):
            code = ""
            for k, w in enumerate(some):
                first = w["key"] and not (k and some[k - 1]["key"])
                last = w["key"] and not (k + 1 < len(some) and some[k + 1]["key"])
                code += ("#box[" if first else "") + _safe(w["text"]) + ("] <key>" if last else "") + " "
            made = Typst(f'#set text(font: "{LETTER}")\n{code}', color=INK)
            if "<key>" in code:
                made.select("key").set_color(YELLOW_KEY)
            return made.scale(self.caption_size / PIXELS_OF_48)

        def cost(c):
            torn = card[c - 1]["key"] and card[c]["key"]
            stop = re.search(r"[.!?]$", card[c - 1]["text"])
            return max(width(card[:c]), width(card[c:])) + (6 if torn else 0) - (12 if stop else 0)

        rows = [card]
        if width(card) > 24 or any(re.search(r"[.!?]$", w["text"]) for w in card[:-1]):
            cut = min(range(1, len(card)), key=cost)
            rows = [card[:cut], card[cut:]]
        em = self.caption_size / 120
        picture = VGroup()
        for n, some in enumerate(rows):
            row = line(some)
            tail = 0.22 * em if any(re.search(r"[gjpqy,;()]", w["text"]) for w in some) else 0
            row.move_to(DOWN * n * em * 1.3, aligned_edge=DOWN).shift(DOWN * tail)
            picture.add(row)
        if picture.width > 7.9:
            picture.scale_to_fit_width(7.9)
        return picture.shift(UP * self.caption_y)

    def _show_card(self, layer, dt=0):
        t = self.now
        layer.submobjects = []
        for card in self._cards:
            if card["start"] <= t < card["end"]:
                p = min(1, (t - card["start"]) / 0.18, max(0, (card["end"] - t) / 0.1))
                picture = card["picture"].copy()
                picture.set_opacity(p)
                # The captions stay where they are when the camera moves
                frame = self.camera.frame
                zoom = frame.width / config.frame_width
                picture.scale(zoom, about_point=ORIGIN).shift(frame.get_center())
                layer.submobjects = [picture]
                break
        return layer

    def source(self, text, y=-2.95):
        """Where the numbers come from. Goes under the drawing, small and quiet."""
        return words(text, 32, QUIET).move_to(UP * y)
