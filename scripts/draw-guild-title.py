"""Draw the guild sign master from original outlines using Pillow."""

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = (982, 110)
SCALE = 3
INK = '#000000'


class Pen:
    def __init__(self, draw, left):
        self.draw = draw
        self.left = left

    def stroke(self, *points, fill=255):
        self.draw.polygon([((self.left + x) * SCALE, y * SCALE) for x, y in points], fill=fill)

    def bar(self, x1, y, x2, *, tip=7, thickness=3):
        self.stroke((x1, y + 1), (x2 - tip - 4, y), (x2 - tip, y - tip),
                    (x2, y + 1), (x2 - 2, y + thickness), (x1 + 2, y + thickness + 1))

    def stem(self, x, y1, y2, width=11):
        self.stroke((x - 2, y1), (x + width, y1 + 4), (x + width - 1, y2 - 4),
                    (x + width - 5, y2), (x, y2), (x + 1, y1 + 7))

    def fold(self, x1, y1, x2, y2, width=10):
        self.stroke((x1, y1 + 1), (x2 - width - 3, y1), (x2 - width, y1 - 4),
                    (x2 + 2, y1 + 2), (x2 - 1, y1 + 6), (x2 - 1, y2 - 6),
                    (x2 - 4, y2 - 1), (x2 - width, y2), (x2 - width, y1 + 4), (x1 + 2, y1 + 4))


def latin(draw):
    # A, n, i, t, a. Each letter is drawn from its own silhouette.
    p = Pen(draw, 12)
    p.stroke((9, 86), (30, 24), (44, 21), (66, 84), (73, 87), (73, 92),
             (45, 92), (45, 87), (52, 84), (33, 34), (15, 84), (23, 87),
             (23, 92), (1, 92), (1, 87))
    p.stroke((19, 64), (51, 63), (52, 68), (18, 69))

    p = Pen(draw, 86)
    p.stroke((1, 49), (19, 44), (19, 85), (25, 88), (25, 92), (0, 92),
             (0, 88), (6, 85), (6, 55), (1, 53))
    p.stroke((16, 56), (26, 47), (34, 44), (43, 45), (49, 50), (51, 58),
             (51, 85), (57, 88), (57, 92), (32, 92), (32, 88), (38, 85),
             (38, 59), (36, 53), (31, 52), (24, 55), (17, 63))

    p = Pen(draw, 144)
    p.stroke((4, 49), (21, 44), (21, 85), (27, 88), (27, 92), (2, 92),
             (2, 88), (8, 85), (8, 55), (4, 53))
    p.stroke((8, 34), (9, 29), (14, 26), (20, 27), (24, 31), (23, 37), (17, 40), (11, 39))

    p = Pen(draw, 173)
    p.stroke((4, 47), (12, 47), (16, 33), (23, 30), (23, 47), (37, 46),
             (36, 52), (23, 53), (23, 80), (25, 85), (31, 86), (38, 82),
             (40, 85), (33, 91), (23, 94), (14, 91), (10, 84), (10, 53), (2, 53))

    p = Pen(draw, 214)
    p.stroke((2, 58), (4, 50), (14, 45), (27, 44), (37, 47), (43, 53),
             (44, 61), (44, 83), (46, 87), (51, 86), (52, 90), (44, 94),
             (36, 92), (32, 86), (30, 90), (22, 93), (13, 94), (5, 91),
             (1, 86), (0, 79), (3, 73), (10, 68), (21, 65), (31, 64),
             (31, 55), (28, 51), (22, 50), (17, 52), (14, 58), (9, 61))
    p.stroke((31, 70), (22, 72), (15, 77), (14, 82), (17, 86), (23, 87),
             (29, 84), (31, 80), fill=0)


def hanzi(draw):
    # 老 · broad descending sweep, over the hooked 匕.
    p = Pen(draw, 274)
    p.bar(15, 25, 75, tip=10)
    p.stem(44, 10, 45, 12)
    p.bar(7, 41, 93, tip=10)
    p.stroke((68, 19), (85, 25), (77, 36), (62, 49), (39, 62), (17, 72), (4, 76),
             (2, 74), (24, 61), (42, 47), (57, 32))
    p.stroke((39, 60), (53, 64), (51, 84), (53, 88), (69, 89), (80, 87), (86, 72),
             (89, 74), (89, 83), (94, 88), (92, 93), (84, 97), (53, 98), (43, 95), (39, 90))
    p.stroke((76, 51), (88, 61), (83, 64), (65, 69), (52, 72), (50, 69), (65, 60))

    # 師 · distinguish the two shallow folds from the tall 巾.
    p = Pen(draw, 371)
    p.stroke((24, 11), (37, 16), (33, 20), (19, 30), (15, 29))
    p.stem(10, 23, 96, 10)
    p.fold(15, 27, 46, 52, 9)
    p.bar(16, 47, 40, tip=0)
    p.fold(15, 62, 49, 91, 10)
    p.bar(16, 84, 42, tip=0)
    p.bar(48, 21, 95, tip=9)
    p.stem(68, 22, 100, 11)
    p.stem(51, 43, 86, 8)
    p.fold(54, 45, 91, 86, 9)

    # 冒 · top strokes float inside 冃, above the three cells of 目.
    p = Pen(draw, 483)
    p.stem(12, 14, 49, 11)
    p.fold(19, 16, 86, 50, 12)
    p.bar(26, 29, 70, tip=0)
    p.bar(26, 40, 71, tip=0)
    p.stem(23, 52, 101, 10)
    p.fold(29, 55, 77, 101, 11)
    p.bar(29, 67, 69, tip=0)
    p.bar(29, 79, 70, tip=0)
    p.bar(30, 92, 71, tip=0)

    # 險 · the folded 阜 sits alongside the paired mouths and feet of 僉.
    p = Pen(draw, 572)
    p.stem(7, 16, 101, 10)
    p.stroke((13, 19), (28, 18), (33, 13), (42, 21), (35, 26), (25, 42), (32, 49),
             (37, 56), (38, 64), (34, 70), (28, 73), (22, 72), (20, 65), (16, 62),
             (25, 63), (29, 60), (28, 52), (22, 43), (27, 22), (13, 23))
    p.stroke((62, 10), (75, 14), (71, 20), (62, 29), (49, 38), (35, 44),
             (33, 41), (47, 30), (56, 19))
    p.stroke((69, 17), (78, 24), (87, 29), (100, 32), (99, 35), (93, 38),
             (90, 44), (80, 37), (71, 28), (65, 20))
    p.bar(49, 37, 85, tip=6)
    p.stem(43, 49, 69, 6)
    p.fold(46, 50, 64, 69, 6)
    p.bar(46, 64, 61, tip=0, thickness=2)
    p.stem(70, 49, 69, 6)
    p.fold(73, 50, 93, 69, 6)
    p.bar(72, 64, 89, tip=0, thickness=2)
    p.stroke((51, 70), (62, 73), (57, 84), (48, 93), (35, 100), (32, 98), (44, 86))
    p.stroke((54, 80), (65, 86), (70, 93), (66, 99), (61, 97), (57, 88), (52, 83))
    p.stroke((80, 70), (90, 73), (87, 82), (81, 91), (69, 101), (65, 99), (75, 86))
    p.stroke((85, 80), (92, 88), (101, 92), (98, 96), (94, 101), (86, 93), (81, 85))

    # 者 · diagonal over the shoulder of 日.
    p = Pen(draw, 676)
    p.bar(13, 24, 68, tip=8)
    p.stem(39, 9, 44, 12)
    p.bar(6, 41, 95, tip=11)
    p.stroke((72, 17), (88, 23), (82, 32), (66, 47), (45, 61), (23, 72), (4, 77),
             (2, 74), (26, 61), (46, 47), (61, 32))
    p.stem(34, 56, 101, 11)
    p.fold(40, 59, 82, 101, 12)
    p.bar(40, 74, 76, tip=0)
    p.bar(40, 92, 76, tip=0)

    # 公 · winged opening and brush-heavy 厶.
    p = Pen(draw, 776)
    p.stroke((31, 15), (47, 20), (43, 28), (33, 40), (19, 53), (5, 62), (2, 59),
             (14, 47), (24, 31))
    p.stroke((60, 14), (64, 15), (71, 29), (84, 41), (98, 47), (94, 52),
             (89, 59), (77, 50), (66, 35), (57, 18))
    p.stroke((44, 45), (61, 51), (56, 57), (38, 77), (30, 84), (81, 78), (83, 83),
             (57, 90), (25, 96), (22, 98), (15, 85), (25, 82), (35, 65))
    p.stroke((66, 63), (81, 72), (90, 83), (94, 93), (91, 100), (84, 101), (80, 96),
             (76, 84), (63, 66))

    # 會 · roof, central lattice and 日 with separate counters.
    p = Pen(draw, 876)
    p.stroke((45, 9), (61, 14), (57, 20), (43, 32), (23, 43), (5, 48), (3, 45),
             (22, 35), (36, 22))
    p.stroke((55, 17), (64, 25), (78, 32), (94, 36), (94, 39), (88, 43),
             (84, 49), (69, 40), (56, 27), (50, 20))
    p.bar(31, 36, 69, tip=6)
    p.stem(16, 43, 70, 9)
    p.fold(20, 46, 83, 70, 10)
    p.stem(45, 46, 66, 8)
    p.stroke((28, 52), (36, 54), (42, 59), (39, 64), (34, 64), (31, 58), (26, 54))
    p.stroke((63, 49), (71, 54), (66, 59), (56, 64), (54, 62))
    p.bar(21, 64, 77, tip=0, thickness=2)
    p.stem(24, 71, 101, 10)
    p.fold(29, 74, 76, 101, 10)
    p.bar(31, 83, 70, tip=0, thickness=2)
    p.bar(31, 94, 70, tip=0, thickness=2)


def main():
    # One frame, center anchor (491, 55), with at least 7 px clear at every edge.
    mask = Image.new('L', tuple(length * SCALE for length in SIZE))
    draw = ImageDraw.Draw(mask)
    latin(draw)
    hanzi(draw)
    alpha = mask.resize(SIZE, Image.Resampling.LANCZOS)
    bounds = alpha.point(lambda value: 255 if value >= 32 else 0).getbbox()
    assert bounds and min(bounds[0], bounds[1], SIZE[0] - bounds[2], SIZE[1] - bounds[3]) >= 7, bounds
    art = Image.new('RGBA', SIZE, INK)
    art.putalpha(alpha)
    root = Path(__file__).resolve().parents[1]
    art.save(root / 'docs/world/art/site/lobby-guild-inscription-v1.png', optimize=True)


if __name__ == '__main__':
    main()
