"""Draw five separate pixel-grained parchment masters with Pillow."""

from math import hypot
from pathlib import Path
from random import Random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUTPUT = Path(__file__).resolve().parents[1] / 'docs/world/art/site'
PIXEL_SIZE = 3
PAPER_FACE = (246, 221, 167)
PAPER_EDGE = ((181, 120, 65), (251, 223, 153), (224, 182, 112), (142, 88, 46))

# Each contour is in clockwise percentages. Keep the text and figure inside it.
SHEETS = {
    'games': ((480, 336), 246, (
        (3, 5), (10, 3), (18, 3), (28, 1.8), (39, 2.5), (53, 1.8), (70, 3), (81, 2), (94, 3), (97, 6),
        (98.5, 15), (97.8, 29), (98.6, 39), (96.7, 47), (98.2, 57), (98, 75), (98.6, 91),
        (96, 94), (94, 97), (85, 98), (69, 97), (57, 98.4), (41, 97), (26, 98.1), (16, 96.4),
        (12, 93), (8, 92), (7, 90), (3, 87), (2, 83), (2.4, 68), (4, 66), (4.9, 63),
        (7, 61), (4.6, 60), (3.9, 58.5), (2.2, 59), (1.4, 48), (2, 34), (1.4, 19),
    )),
    'science': ((480, 336), 491, (
        (2.7, 6), (7, 3.4), (19, 2), (31, 2.9), (44, 2), (53, 3.2), (63, 2), (79, 2), (93, 4),
        (96.4, 9), (97.8, 21), (98.4, 34), (97.8, 48), (98.8, 60), (98.1, 73), (97.4, 84),
        (96.5, 90), (93, 91), (91, 94), (85, 97), (67, 98), (55, 96.9), (39, 98), (27, 96.7), (17, 98), (5, 96),
        (2, 90), (2.7, 75), (1.5, 58), (2, 45), (4.6, 36), (3.6, 32), (1.7, 31), (1.4, 18),
    )),
    'downloads': ((520, 154), 163, (
        (2, 10), (6, 5), (14, 3), (20, 3.6), (21.2, 11), (22.5, 14.4), (23.2, 9), (24, 4.3),
        (34, 3), (44, 4), (52, 6.5), (56, 4.1), (65, 3),
        (82, 4.5), (94, 3.5), (97, 10), (98.6, 26), (97, 43), (98.4, 52), (98.5, 74), (96.8, 92),
        (89, 96), (75, 95), (64, 98), (47, 96), (33, 97), (21, 95), (12, 97), (3.4, 94), (1.8, 83),
        (1.4, 69), (2.3, 52), (1.3, 40), (2.1, 26), (1.4, 19),
    )),
    'teacher-tools': ((300, 154), 782, (
        (4, 8), (10, 4), (22, 4.8), (36, 3), (51, 4), (61, 2.9), (75, 4), (86, 4), (91, 7), (93, 11),
        (96, 16), (97.1, 32), (98, 46), (97.3, 60), (98.4, 72), (96, 77), (97.6, 86), (95, 93),
        (88, 96.5), (72, 95), (57, 97), (45, 94), (30, 97.4), (18, 96), (8, 97), (3.5, 90),
        (2.3, 77), (4, 64), (2, 54), (2, 43), (3, 27), (2.2, 17),
    )),
    'world': ((656, 180), 321, (
        (2.4, 7), (6, 6), (14, 3.5), (25, 3.9), (35, 2.8), (49, 4.2), (61, 3.1), (75, 3.5),
        (86, 3), (95, 6), (98, 12), (98.6, 28), (97.5, 47), (98.4, 59), (98.2, 78), (96.7, 92),
        (90, 96.7), (87, 95), (86.2, 90), (85.1, 87), (84.5, 93), (82, 96),
        (73, 96), (62, 98), (48, 96), (34, 97.4), (20, 96), (9, 97.5), (4, 94),
        (3, 87), (1.7, 83), (2.3, 69), (1.5, 51), (2.2, 36), (1.4, 17),
    )),
}

# Hand-placed folds and short splits follow the most worn edges of each sheet.
CREASES = {
    'games': (((4, 84), (10, 86), (16, 90), (19, 95)),
              ((6, 62), (10, 61), (18, 66), (26, 64)),
              ((83, 3), (87, 8), (91, 15), (87, 24)),
              ((96, 82), (89, 77), (80, 75), (75, 67)),
              ((17, 4), (18, 13), (22, 20), (29, 24))),
    'science': (((3, 33), (9, 35), (10, 38), (15, 40)),
                ((98, 82), (92, 83), (86, 78), (78, 81)),
                ((13, 3), (10, 10), (6, 14), (2, 15)),
                ((14, 96), (17, 86), (24, 81), (33, 79)),
                ((85, 5), (81, 15), (84, 25), (77, 33))),
    'downloads': (((22, 13), (23, 20), (27, 26), (27.5, 45)),
                  ((94, 5), (93, 18), (96, 29), (99, 39)),
                  ((3, 87), (10, 72), (14, 75), (22, 65)),
                  ((82, 97), (79, 83), (73, 78), (71, 67))),
    'teacher-tools': (((83, 4), (85, 12), (90, 22), (97, 26)),
                      ((2, 74), (8, 78), (13, 83), (17, 96)),
                      ((15, 5), (18, 15), (26, 24), (21, 34)),
                      ((89, 92), (86, 81), (80, 76), (78, 66))),
    'world': (((5, 5), (8, 15), (15, 23), (23, 38)),
              ((85, 89), (84, 81), (81, 70), (72, 64)),
              ((98, 16), (94, 22), (90, 25), (86, 38)),
              ((8, 96), (14, 79), (23, 71), (27, 64))),
}


def torn_edge(size, outline, rng):
    width, height = size
    anchors = [(1 + x * (width - 3) / 100, 1 + y * (height - 3) / 100) for x, y in outline]
    points = []
    for (x, y), (end_x, end_y) in zip(anchors, anchors[1:] + anchors[:1]):
        dx, dy = end_x - x, end_y - y
        length = hypot(dx, dy)
        pieces = max(1, round(length / 2.4))
        for i in range(pieces):
            t = i / pieces
            # Several fine fibres break up each larger fold or tear.
            fray = rng.uniform(-.55, .40) if i else 0
            points.append((round(x + dx * t - dy * fray / length), round(y + dy * t + dx * fray / length)))
    mask = Image.new('L', size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return mask


def fibre_texture(size, rng):
    width, height = size
    fibres = Image.new('L', size, 128)
    draw = ImageDraw.Draw(fibres)
    for _ in range(width * height // 185):
        x, y = rng.randrange(width), rng.randrange(height)
        margin = min(x / width, y / height, 1 - x / width, 1 - y / height)
        if margin < .19 or rng.random() < .16:
            length = rng.randrange(1, 5)
            draw.line(((x, y), (x + length, y + length // 4)), fill=rng.choice((103, 147, 157)))
    return fibres


def crease_texture(size, paths):
    width, height = size
    folds = Image.new('L', size, 128)
    draw = ImageDraw.Draw(folds)
    for path in paths:
        points = [(round(x * width / 100), round(y * height / 100)) for x, y in path]
        for index, ((x1, y1), (x2, y2)) in enumerate(zip(points, points[1:])):
            # A narrow pale ridge sits next to the dark side of the fold.
            draw.line(((x1, y1 + 1), (x2, y2 + 1)), fill=180 - index * 13, width=1)
            draw.line(((x1, y1), (x2, y2)), fill=52 + index * 20, width=1)
    return folds


def paint(size, outline, seed, creases):
    rng = Random(seed)
    grid = tuple(round(length / PIXEL_SIZE) for length in size)
    width, height = grid
    mask = torn_edge(grid, outline, rng)
    fibres = fibre_texture(grid, rng)
    folds = crease_texture(grid, creases)
    inner = mask.filter(ImageFilter.MinFilter(3))
    paper_face = mask.filter(ImageFilter.MinFilter(5))
    light_side = ImageChops.offset(mask, 2, 2)
    shades = zip(*(layer.get_flattened_data() for layer in (mask, inner, paper_face, light_side, fibres, folds)))
    pixels = []
    for index, (alpha, inside, face, shadow, fibre, fold) in enumerate(shades):
        if not alpha:
            pixels.append((0, 0, 0, 0))
            continue
        if not inside:
            colour = PAPER_EDGE[3 if shadow else 0]
        elif not face:
            colour = PAPER_EDGE[2 if shadow else 1]
        else:
            y, x = divmod(index, width)
            across, down = x / width, y / height
            # A broad bend catches light near the top and casts shade below its crest.
            crest = .20 + .15 * across + .18 * (across - .45) ** 2
            highlight = 17 * max(0, 1 - abs(down - crest) / .45)
            underside = 20 * max(0, (down - .49) / .51) + 5 * across
            light = round((highlight - underside) / 3) * 3
            shift = light + round((fibre - 128) * .28 + (fold - 128) * .58)
            colour = tuple(min(255, channel + round(shift * warmth))
                           for channel, warmth in zip(PAPER_FACE, (.80, 1, 1.17)))
        pixels.append((*colour, 255))
    image = Image.new('RGBA', grid)
    image.putdata(pixels)
    return image.resize(size, Image.Resampling.NEAREST)


def main():
    # Independent 1 × 1 frames, centred with a minimum 2 px transparent gutter.
    for name, (size, seed, outline) in SHEETS.items():
        image = paint(size, outline, seed, CREASES[name])
        left, top, right, bottom = image.getchannel('A').getbbox()
        assert min(left, top, size[0] - right, size[1] - bottom) >= 2, name
        image.save(OUTPUT / f'lobby-parchment-{name}-v3.png', optimize=True)


if __name__ == '__main__':
    main()
