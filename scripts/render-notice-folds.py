"""Render registered parchment frames from the existing notice images."""

import argparse
from io import BytesIO
import json
from math import asin, ceil, cos, pi, sin
from pathlib import Path
from statistics import median
from zipfile import ZIP_DEFLATED, ZipFile

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / 'docs/world/art/site'
PLAYBACK = json.loads((ROOT / 'src/app/notice-turn.json').read_text(encoding='utf-8'))
PAPERS = {
    'science': '科學小實驗',
    'downloads': '素材下載',
    'teacher-tools': '老師工具',
    'world': '虛擬世界入口',
}
ORIGIN_X, ORIGIN_Y = PLAYBACK['paperOrigin']
SAFE_PADDING = PLAYBACK['safePadding']
COLUMNS, ROWS = PLAYBACK['grid']
HOVER_END = PLAYBACK['hoverEnd']
RELEASE_START = len(PLAYBACK['sourceFrames'])
FOLD_END = RELEASE_START - 1
NEAREST = Image.Resampling.NEAREST
NORMAL_X, NORMAL_Y = 0.6, 0.8
# Choose the visible curl separately for each paper proportion.
HOVER_SOURCE = {'science': 39, 'downloads': 42, 'teacher-tools': 37, 'world': 44}
# Replace AutoSprite frames that introduced white marks near the crease.
EXPORT_SUBSTITUTIONS = {'downloads': {50: 49}, 'world': {45: 44, 46: 47}}


def smoothstep(t):
    return t * t * (3 - 2 * t)


def fold_frame(paper, frame_size, origin, travel, curl=3.2):
    """Project a diagonal cylindrical fold while sampling its original paper."""
    width, height = paper.size
    nx, ny = NORMAL_X, NORMAL_Y
    extent = nx * (width - 1) + ny * (height - 1)
    crease = extent - travel
    radius = min(0.15 * height, travel / curl)
    arc = pi * radius
    source = paper.load()
    frame = Image.new('RGBA', frame_size)
    target = frame.load()

    for y in range(frame.height):
        dy = y - origin[1]
        for x in range(frame.width):
            dx = x - origin[0]
            delta = nx * dx + ny * dy - crease
            if delta > radius:
                continue
            if delta > 0:
                angle = asin(delta / radius)
                distances = (radius * (pi - angle), radius * angle)
            else:
                distances = (arc - delta / 0.84, delta)

            for distance in distances:
                displacement = distance - delta
                sx = round(dx + nx * displacement)
                sy = round(dy + ny * displacement)
                if not (0 <= sx < width and 0 <= sy < height):
                    continue
                r, g, b, alpha = source[sx, sy]
                if not alpha:
                    continue

                if distance > 0:
                    angle = min(pi, distance / radius)
                    light = 0.86 + 0.08 * sin(angle) + 0.05 * max(0, cos(angle))
                    tint = round(light * 20) / 20
                    r, g, b = (round(r * tint), round(g * tint * 0.985), round(b * tint * 0.95))
                else:
                    # A narrow shadow on the front marks the actual crease.
                    shade = 0.90 if delta > -1.5 else 0.95 if delta > -3 else 1
                    r, g, b = round(r * shade), round(g * shade), round(b * shade)

                if alpha == 255:
                    target[x, y] = (r, g, b, alpha)
                    break
                if not target[x, y][3]:
                    target[x, y] = (r, g, b, alpha)
                    break
    return frame


def release_frame(paper, origin, pose):
    sx, sy = pose['scale']
    dx, dy = pose['offset']
    x, y = origin
    frame = paper.transform(paper.size, Image.Transform.AFFINE, (
        1 / sx, 0, x - (x + dx) / sx,
        0, 1 / sy, y - (y + dy) / sy,
    ), NEAREST)
    frame.putalpha(frame.getchannel('A').point(lambda alpha: round(alpha * pose['opacity'])))
    return frame


def frames_for(paper):
    extent = NORMAL_X * (paper.width - 1) + NORMAL_Y * (paper.height - 1)
    full_travel = extent * 0.54
    # Wider notices move further above their top edge when the corner folds back.
    reach = max(0, NORMAL_X * (paper.width - 1) - (extent - full_travel))
    radius = min(0.15 * paper.height, full_travel / 3.2)
    upper_travel = NORMAL_Y * max(0, reach + 0.84 * (reach - pi * radius))
    origin = (ORIGIN_X, max(ORIGIN_Y, ceil(upper_travel) + SAFE_PADDING + 7))
    frame_size = (paper.width + 2 * ORIGIN_X, paper.height + origin[1] + ORIGIN_Y + 2)
    flat = Image.new('RGBA', frame_size)
    flat.paste(paper, origin)
    frames = [flat]
    hover_travel = min(extent * 0.23, paper.height * 0.52)
    # Stop at the same folded phase on all four cards before the release.
    for index in range(1, FOLD_END + 1):
        if index <= HOVER_END:
            travel = hover_travel * smoothstep(index / HOVER_END)
            curl = 4.8
        else:
            phase = (index - HOVER_END) / (FOLD_END - HOVER_END)
            travel = hover_travel + (full_travel - hover_travel) * phase ** 1.2
            curl = 4.8 - phase * 1.6
        frames.append(fold_frame(paper, frame_size, origin, travel, curl))
    folded = frames[-1]
    frames.extend(release_frame(folded, origin, pose) for pose in PLAYBACK['release'])
    frames.append(Image.new('RGBA', frame_size))
    return frames, origin


def assemble(frames, name):
    width, height = frames[0].size
    atlas = Image.new('RGBA', (width * COLUMNS, height * ROWS))
    assert len(frames) == COLUMNS * ROWS
    for index, frame in enumerate(frames):
        bounds = frame.getchannel('A').getbbox()
        if index == len(frames) - 1:
            assert bounds is None, (name, index, bounds)
        else:
            assert bounds is not None, (name, index)
            left, top, right, bottom = bounds
            assert min(left, top, width - right, height - bottom) >= SAFE_PADDING, (name, index, bounds)
        row, column = divmod(index, COLUMNS)
        atlas.paste(frame, (column * width, row * height))
    return atlas


def prepare_keyframes(frames, directory, name):
    width, height = frames[0].size
    scale = min(2, 512 / width, 512 / height)
    size = (round(width * scale), round(height * scale))
    origin = ((512 - size[0]) // 2, (512 - size[1]) // 2)
    for label, frame in (('flat', 0), ('hover', HOVER_END), ('folded', FOLD_END)):
        key = Image.new('RGBA', (512, 512))
        key.paste(frames[frame].resize(size, NEAREST), origin)
        key.save(directory / f'{name}-{label}.png', optimize=True)


def auto_sprite_frames(path):
    with ZipFile(path) as archive:
        sheet_name, = (name for name in archive.namelist() if name.endswith('.png'))
        metadata_name, = (name for name in archive.namelist() if name.endswith('-atlas.json'))
        sheet = Image.open(BytesIO(archive.read(sheet_name))).convert('RGBA')
        regions = json.loads(archive.read(metadata_name))['frames']
        assert len(regions) == 64, path
        for index in range(len(regions)):
            region = regions[str(index)]
            left, top, width, height = (region[key] for key in ('x', 'y', 'w', 'h'))
            assert (width, height) == (512, 512), (path, index, region)
            frame = sheet.crop((left, top, left + width, top + height))
            frame.putalpha(frame.getchannel('A').point(lambda alpha: alpha if alpha >= 12 else 0))
            yield frame


def left_anchor(image, probe_width):
    alpha = image.getchannel('A')
    visible = alpha.point(lambda value: 255 if value >= 128 else 0)
    left, top, _, bottom = visible.getbbox()
    # The crease starts at the opposite corner, so this strip stays on the board.
    tops = []
    for x in range(left + probe_width // 2, left + probe_width + 1, 3):
        bounds = visible.crop((x, top, x + 1, bottom)).getbbox()
        if bounds:
            tops.append(top + bounds[1])
    return left, round(median(tops))


def align_frame(frame, points, probe_width, last_scale):
    left, top = left_anchor(frame, probe_width)
    pixels = frame.load()

    def distance(scale, ox, oy):
        loss = 0
        for x, y, r, g, b, alpha in points:
            sx = round(left + ox + x * scale)
            sy = round(top + oy + y * scale)
            if not (0 <= sx < frame.width and 0 <= sy < frame.height):
                loss += alpha * 2
                continue
            other = pixels[sx, sy]
            loss += abs(other[3] - alpha) * 2
            if alpha > 128 and other[3] > 128:
                loss += abs(other[0] - r) + abs(other[1] - g) + abs(other[2] - b)
        return loss + 250 * abs(scale - last_scale) + 3 * (abs(ox) + abs(oy))

    coarse = ((
        distance(scale, x, y), scale, x, y,
    ) for scale in (tick / 50 for tick in range(44, 69)) for x in (-2, 0, 2) for y in (-2, 0, 2))
    _, scale, offset_x, offset_y = min(coarse)
    fine = ((
        distance(value, x, y), value, x, y,
    ) for value in (scale + adjustment / 200 for adjustment in (-2, -1, 0, 1, 2))
        for x in range(offset_x - 1, offset_x + 2) for y in range(offset_y - 1, offset_y + 2))
    _, scale, offset_x, offset_y = min(fine)
    return (left + offset_x, top + offset_y), scale


def stationary_corner(flat, origin, paper_size):
    """Mask the unbent upper-left corner, with a short blend into the fold."""
    right = origin[0] + round(paper_size[0] * 0.26)
    bottom = origin[1] + round(paper_size[1] * 0.45)
    fade = [round(255 * step / 8) for step in range(8)]
    horizontal = Image.new('L', (right, 1))
    horizontal.putdata([255] * (right - 8) + fade[::-1])
    vertical = Image.new('L', (1, bottom))
    vertical.putdata([255] * (bottom - 8) + fade[::-1])
    mask = ImageChops.multiply(horizontal.resize((right, bottom), NEAREST), vertical.resize((right, bottom), NEAREST))
    area = (0, 0, right, bottom)
    return flat.crop(area), area, mask


def register_auto_sprite(path, name, frames, origin, paper):
    raw = list(auto_sprite_frames(path))
    initial = raw[0]
    left, top, right, _ = initial.getchannel('A').getbbox()
    reference_width = right - left
    probe_width = round(reference_width * 0.17)
    ref_left, ref_top = left_anchor(initial, probe_width)
    reference_pixels = initial.load()
    points = [
        (x, y, *reference_pixels[ref_left + x, ref_top + y])
        for y in range(-5, round(reference_width * 0.16), 4)
        for x in range(-4, probe_width + 1, 4)
        if ref_left + x >= 0 and ref_top + y >= 0
    ]
    paper_bounds = paper.getchannel('A').getbbox()
    scale_to_target = reference_width / (paper_bounds[2] - paper_bounds[0])
    target_x = origin[0] + paper_bounds[0]
    target_y = origin[1] + paper_bounds[1] + (ref_top - top) / scale_to_target
    hold = HOVER_SOURCE[name]
    source_indices = [round(31 + (hold - 31) * i / HOVER_END) for i in range(1, HOVER_END + 1)]
    source_indices += [round(hold + (63 - hold) * i / (FOLD_END - HOVER_END)) for i in range(1, FOLD_END - HOVER_END + 1)]
    substitutions = EXPORT_SUBSTITUTIONS.get(name, {})
    flat, corner_area, corner_mask = stationary_corner(frames[0], origin, paper.size)
    result = [frames[0]]
    alignment = []
    last_scale = 1
    for raw_frame in raw[31:]:
        anchor, last_scale = align_frame(raw_frame, points, probe_width, last_scale)
        alignment.append((*anchor, last_scale))
    for index in source_indices:
        index = substitutions.get(index, index)
        ax, ay, fitted_scale = alignment[index - 31]
        before = alignment[max(0, index - 32)][2]
        after = alignment[min(len(alignment) - 1, index - 30)][2]
        scale = scale_to_target * (before + 2 * fitted_scale + after) / 4
        frame = raw[index].transform(frames[0].size, Image.Transform.AFFINE, (
            scale, 0, ax - target_x * scale,
            0, scale, ay - target_y * scale,
        ), NEAREST)
        frame.paste(Image.composite(flat, frame.crop(corner_area), corner_mask), corner_area[:2])
        result.append(frame)

    folded = result[-1]
    result.extend(release_frame(folded, origin, pose) for pose in PLAYBACK['release'])
    result.append(frames[-1])
    return result


def preview(frames, path):
    # Dwell on the hover pose so both phases are visible in the review.
    duration = [28] * len(frames)
    duration[0] = 550
    duration[HOVER_END] = 620
    duration[-1] = 350
    for index in range(HOVER_END + 1, len(frames) - 1):
        duration[index] = 20
    backgrounds = []
    for frame in frames:
        base = Image.new('RGBA', frame.size, '#4a3024')
        base.alpha_composite(frame)
        backgrounds.append(base.convert('RGB'))
    backgrounds[0].save(path, save_all=True, append_images=backgrounds[1:], duration=duration, loop=0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--autosprite', action='append', default=[], metavar='NAME=ZIP')
    args = parser.parse_args()
    output = args.output
    exports = dict(value.split('=', 1) for value in args.autosprite)
    output.mkdir(parents=True, exist_ok=True)
    keys = output / 'storyboard'
    keys.mkdir(exist_ok=True)
    spec = {}
    with ZipFile(output / 'parchment-flips.zip', 'w', ZIP_DEFLATED) as archive:
        for name, label in PAPERS.items():
            path = MASTER / f'lobby-parchment-{name}-v3.png'
            source = Image.open(path).convert('RGBA')
            paper = source.resize((source.width // 2, source.height // 2), NEAREST)
            frames, origin = frames_for(paper)
            prepare_keyframes(frames, keys, name)
            if name in exports:
                frames = register_auto_sprite(exports[name], name, frames, origin, paper)
            atlas = assemble(frames, name)
            destination = output / f'lobby-{name}-paper-turn-v1.png'
            atlas.save(destination, optimize=True)
            preview(frames, output / f'{name}-preview.gif')
            spec[name] = {
                'title': label,
                'source': path.name,
                'hoverSource': 'AutoSprite Storyboard' if name in exports else 'Projected original parchment',
                'flipSource': 'AutoSprite Storyboard' if name in exports else 'Projected original parchment',
                'sheet': destination.name,
                'sheetSize': atlas.size,
                'frameSize': frames[0].size,
                'paperSize': paper.size,
                'paperOrigin': origin,
                'safePadding': SAFE_PADDING,
                'grid': PLAYBACK['grid'],
                'hoverEnd': HOVER_END,
                'hoverMs': PLAYBACK['hoverMs'],
                'flipMs': PLAYBACK['flipMs'],
                'lastFrame': 'transparent',
            }
            archive.write(destination, destination.name)
            for index, frame in enumerate(frames):
                entry = BytesIO()
                frame.save(entry, format='PNG')
                archive.writestr(f'{name}/{index:02}.png', entry.getvalue())
            print(f'{label}: {atlas.size}, {len(frames)} frames')
        data = json.dumps(spec, ensure_ascii=False, indent=2) + '\n'
        archive.writestr('manifest.json', data)
    (output / 'manifest.json').write_text(data, encoding='utf-8')


if __name__ == '__main__':
    main()
